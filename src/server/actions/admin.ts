"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, passwordVersion, requirePermission, setSessionCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  adminUserSchema,
  bannerSchema,
  brandSchema,
  categorySchema,
  collectionSchema,
  fieldErrors,
  GENDERS,
  MOVEMENTS,
  productSchema,
  sitePageSchema,
  type FieldErrors,
} from "@/lib/validators";
import { applyDiscount } from "@/lib/credit";
import {
  deleteProductImage,
  detectImage,
  MAX_IMAGE_BYTES,
  saveProductImage,
} from "@/lib/storage";
import { SITE_PAGE_SLUGS } from "@/lib/content/defaults";
import { slugify } from "@/lib/utils";
import { t } from "@/lib/i18n";
import {
  isSafeImageUrl,
  parseDiscountInput,
  parsePriceInput,
  PRICE_FORMAT_MESSAGE,
} from "@/app/admin/(panel)/products/_lib/price";

export type AdminFormState = {
  ok?: boolean;
  message?: string;
  errors?: FieldErrors;
  /** CSV idxalında buraxılan sətirlərin səbəbləri */
  details?: string[];
};

const IMAGE_URL_MESSAGE = "Şəkil linki https:// ilə başlamalıdır (və ya şəkli yükləyin).";

function authFail(error: unknown): AdminFormState {
  if (error instanceof AuthError) {
    return {
      ok: false,
      message:
        error.kind === "unauthenticated"
          ? "Sessiya bitib. Səhifəni yeniləyib yenidən daxil olun."
          : t.admin.noPermission,
    };
  }
  console.error("[admin]", error);
  return { ok: false, message: t.errors.generalBody };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function invalid(errors: FieldErrors): AdminFormState {
  return { ok: false, message: "Qırmızı ilə göstərilən sahələri düzəldin.", errors };
}

/** FormData-dan checkbox/text/çoxlu dəyər oxuma */
function fd(form: FormData, key: string): string | undefined {
  const v = form.get(key);
  return typeof v === "string" ? v : undefined;
}
function fdAll(form: FormData, key: string): string[] {
  return form.getAll(key).filter((v): v is string => typeof v === "string" && v.length > 0);
}

/** Kataloq dəyişikliyi mağazanın bütün səhifələrində görünsün */
function refreshStorefront(): void {
  revalidatePath("/", "layout");
}

/**
 * Əvəz edilmiş/silinmiş şəkli anbardan silir — yalnız artıq heç bir yerdə
 * (köhnə müraciətlərdəki surət daxil) istifadə olunmursa. Xəta saxlamanı pozmur.
 */
async function removeUnusedImages(urls: (string | null | undefined)[]): Promise<void> {
  for (const url of new Set(urls)) {
    if (!url) continue;
    try {
      const uses = await Promise.all([
        prisma.productImage.count({ where: { url } }),
        prisma.brand.count({ where: { logoUrl: url } }),
        prisma.category.count({ where: { imageUrl: url } }),
        prisma.collection.count({ where: { imageUrl: url } }),
        prisma.banner.count({ where: { imageUrl: url } }),
        prisma.creditRequestItem.count({ where: { imageUrl: url } }),
      ]);
      if (uses.every((n) => n === 0)) await deleteProductImage(url);
    } catch (error) {
      console.error("[admin/removeUnusedImages]", error);
    }
  }
}

/** Slug unikal olana qədər -2, -3 … əlavə edir */
async function uniqueSlug(
  table: "product" | "brand" | "category" | "collection",
  base: string,
  ignoreId?: string,
): Promise<string> {
  const root = base || randomUUID().slice(0, 8);
  let candidate = root;
  let n = 1;

  const find = async (slug: string): Promise<{ id: string } | null> => {
    switch (table) {
      case "product":
        return prisma.product.findUnique({ where: { slug }, select: { id: true } });
      case "brand":
        return prisma.brand.findUnique({ where: { slug }, select: { id: true } });
      case "category":
        return prisma.category.findUnique({ where: { slug }, select: { id: true } });
      case "collection":
        return prisma.collection.findUnique({ where: { slug }, select: { id: true } });
    }
  };

  for (;;) {
    const existing = await find(candidate);
    if (!existing || existing.id === ignoreId) return candidate;
    n += 1;
    candidate = `${root}-${n}`;
  }
}

/** "42", "42,5", "42 mm" → "42.5"; boş sahə → ""; oxunmayan dəyər → null */
function parseDiameter(raw: string): string | null {
  const value = raw.trim().replace(/\s*(mm|мм)$/i, "");
  if (value === "") return "";
  if (!/^\d{1,3}([.,]\d+)?$/.test(value)) return null;
  const mm = Number(value.replace(",", "."));
  return mm > 0 && mm < 200 ? String(mm) : null;
}

/* -------------------------------------------------------------------------- */
/*                                  məhsul                                    */
/* -------------------------------------------------------------------------- */

export async function saveProduct(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  let newId: string | null = null;

  try {
    await requirePermission("product.write");

    // Qiymətlər əvvəlcə sərt qayda ilə oxunur: səhv yazılmış endirim səssizcə 0 olmasın.
    const priceErrors: FieldErrors = {};
    const price = parsePriceInput(fd(form, "price") ?? "");
    const creditPrice = parsePriceInput(fd(form, "creditPrice") ?? "");
    const cashDiscount = parseDiscountInput(fd(form, "cashDiscount") ?? "");
    const creditDiscount = parseDiscountInput(fd(form, "creditDiscount") ?? "");
    if (!price) priceErrors.priceQepik = `Nağd qiyməti yazın. ${PRICE_FORMAT_MESSAGE}`;
    if (!creditPrice) priceErrors.creditPriceQepik = `Kredit qiymətini yazın. ${PRICE_FORMAT_MESSAGE}`;
    if (cashDiscount === null) priceErrors.cashDiscountQepik = PRICE_FORMAT_MESSAGE;
    if (creditDiscount === null) priceErrors.creditDiscountQepik = PRICE_FORMAT_MESSAGE;
    if (price && cashDiscount !== null && cashDiscount >= price) {
      priceErrors.cashDiscountQepik = "Endirim nağd qiymətdən az olmalıdır.";
    }
    if (creditPrice && creditDiscount !== null && creditDiscount >= creditPrice) {
      priceErrors.creditDiscountQepik = "Endirim kredit qiymətindən az olmalıdır.";
    }

    // Tam ədəd yoxlamaları: sxemin standart mesajları ingiliscədir, böyük ədəd isə Int-i daşırır.
    const numberErrors: FieldErrors = {};
    if (!/^\d{0,6}$/.test(fd(form, "stock") ?? "")) {
      numberErrors.stock = "Ehtiyat 0 və ya müsbət tam ədəd olmalıdır.";
    }
    if (Number(fd(form, "warrantyMonths") || 0) > 600) {
      numberErrors.warrantyMonths = "Zəmanət müddəti ayla yazılır (ən çox 600).";
    }
    const diameter = parseDiameter(fd(form, "caseDiameterMm") ?? "");
    if (diameter === null) {
      numberErrors.caseDiameterMm = "Diametri rəqəmlə yazın, məs. 42 və ya 42,5.";
    }
    if (Object.keys(numberErrors).length > 0) return invalid(numberErrors);

    const parsed = productSchema.safeParse({
      id: fd(form, "id"),
      model: fd(form, "model") ?? "",
      slug: fd(form, "slug"),
      reference: fd(form, "reference"),
      brandId: fd(form, "brandId") ?? "",
      categoryId: fd(form, "categoryId"),
      priceQepik: (price ?? 0) / 100,
      creditPriceQepik: (creditPrice ?? 0) / 100,
      cashDiscountQepik: (cashDiscount ?? 0) / 100,
      creditDiscountQepik: (creditDiscount ?? 0) / 100,
      stock: fd(form, "stock") || "0",
      trackStock: fd(form, "trackStock"),
      gender: fd(form, "gender") ?? "UNISEX",
      shortDesc: fd(form, "shortDesc"),
      description: fd(form, "description"),
      movement: fd(form, "movement") ?? "",
      caseDiameterMm: diameter ?? "",
      caseMaterial: fd(form, "caseMaterial"),
      strapMaterial: fd(form, "strapMaterial"),
      glassType: fd(form, "glassType"),
      waterResistance: fd(form, "waterResistance"),
      dialColor: fd(form, "dialColor"),
      warrantyMonths: fd(form, "warrantyMonths"),
      isNew: fd(form, "isNew"),
      isBestseller: fd(form, "isBestseller"),
      isActive: fd(form, "isActive"),
      metaTitle: fd(form, "metaTitle"),
      metaDescription: fd(form, "metaDescription"),
      images: [...new Set(fdAll(form, "images").map((url) => url.trim()))],
      collectionIds: fdAll(form, "collectionIds"),
    });

    if (!parsed.success || Object.keys(priceErrors).length > 0) {
      const errors = {
        ...(parsed.success ? {} : fieldErrors(parsed.error)),
        ...priceErrors,
      };
      if (!fd(form, "brandId")) errors.brandId = "Brend seçin.";
      return invalid(errors);
    }

    const d = parsed.data;
    if (!d.images.every(isSafeImageUrl)) return invalid({ images: IMAGE_URL_MESSAGE });

    const brand = await prisma.brand.findUnique({
      where: { id: d.brandId },
      select: { name: true },
    });
    if (!brand) return invalid({ brandId: "Seçilən brend tapılmadı." });

    const slug = await uniqueSlug(
      "product",
      slugify(d.slug ? d.slug : `${brand.name} ${d.model}`),
      d.id,
    );

    const data = {
      model: d.model,
      slug,
      reference: d.reference ?? null,
      brandId: d.brandId,
      categoryId: d.categoryId || null,
      priceQepik: d.priceQepik,
      cashDiscountQepik: d.cashDiscountQepik,
      finalPriceQepik: applyDiscount(d.priceQepik, d.cashDiscountQepik),
      creditPriceQepik: d.creditPriceQepik,
      creditDiscountQepik: d.creditDiscountQepik,
      stock: d.stock,
      trackStock: d.trackStock,
      gender: d.gender,
      shortDesc: d.shortDesc ?? null,
      description: d.description ?? null,
      movement: d.movement ?? null,
      caseDiameterMm: d.caseDiameterMm ?? null,
      caseMaterial: d.caseMaterial ?? null,
      strapMaterial: d.strapMaterial ?? null,
      glassType: d.glassType ?? null,
      waterResistance: d.waterResistance ?? null,
      dialColor: d.dialColor ?? null,
      warrantyMonths: d.warrantyMonths ?? null,
      isNew: d.isNew,
      isBestseller: d.isBestseller,
      isActive: d.isActive,
      metaTitle: d.metaTitle ?? null,
      metaDescription: d.metaDescription ?? null,
    };

    const oldImages = d.id
      ? await prisma.productImage.findMany({ where: { productId: d.id }, select: { url: true } })
      : [];

    const productId = await prisma.$transaction(async (tx) => {
      const product = d.id
        ? await tx.product.update({ where: { id: d.id }, data })
        : await tx.product.create({ data });

      await tx.productImage.deleteMany({ where: { productId: product.id } });
      if (d.images.length) {
        await tx.productImage.createMany({
          data: d.images.map((url, i) => ({
            productId: product.id,
            url,
            alt: `${brand.name} ${d.model} ${i + 1}`,
            sortOrder: i,
          })),
        });
      }

      await tx.productCollection.deleteMany({ where: { productId: product.id } });
      if (d.collectionIds.length) {
        await tx.productCollection.createMany({
          data: d.collectionIds.map((collectionId) => ({ productId: product.id, collectionId })),
          skipDuplicates: true,
        });
      }

      return product.id;
    });

    await removeUnusedImages(oldImages.map((i) => i.url).filter((url) => !d.images.includes(url)));
    refreshStorefront();
    if (!d.id) newId = productId;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return invalid({ slug: "Bu slug artıq istifadə olunur." });
    }
    return authFail(error);
  }

  if (newId) redirect(`/admin/products/${newId}?saved=1`);
  return { ok: true, message: t.admin.products.saved };
}

/** Siyahıdan sürətli endirim tətbiqi / silinməsi (məbləğ ilə, faizsiz) */
export async function setProductDiscount(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("product.write");

    const id = fd(form, "id");
    if (!id) return { ok: false, message: t.errors.generalBody };

    const product = await prisma.product.findUnique({
      where: { id },
      select: { priceQepik: true, creditPriceQepik: true },
    });
    if (!product) return { ok: false, message: t.errors.productNotFound };

    const remove = fd(form, "intent") === "remove";
    const cash = remove ? 0 : parseDiscountInput(fd(form, "cashDiscount") ?? "");
    const credit = remove ? 0 : parseDiscountInput(fd(form, "creditDiscount") ?? "");

    const errors: FieldErrors = {};
    if (cash === null) errors.cashDiscountQepik = PRICE_FORMAT_MESSAGE;
    else if (cash > 0 && cash >= product.priceQepik) {
      errors.cashDiscountQepik = "Endirim nağd qiymətdən az olmalıdır.";
    }
    if (credit === null) errors.creditDiscountQepik = PRICE_FORMAT_MESSAGE;
    else if (credit > 0 && credit >= product.creditPriceQepik) {
      errors.creditDiscountQepik = "Endirim kredit qiymətindən az olmalıdır.";
    }
    if (cash === null || credit === null || Object.keys(errors).length > 0) {
      return { ok: false, errors };
    }

    // Baza qiyməti bu arada dəyişibsə, köhnə qiymətə görə hesablanmış yekun yazılmır.
    const result = await prisma.product.updateMany({
      where: {
        id,
        priceQepik: product.priceQepik,
        creditPriceQepik: product.creditPriceQepik,
      },
      data: {
        cashDiscountQepik: cash,
        creditDiscountQepik: credit,
        finalPriceQepik: applyDiscount(product.priceQepik, cash),
      },
    });
    if (result.count === 0) {
      return { ok: false, message: "Qiymət bu arada dəyişib. Səhifəni yeniləyin." };
    }

    refreshStorefront();
    return {
      ok: true,
      message: cash || credit ? "Endirim tətbiq edildi." : "Endirim silindi.",
    };
  } catch (error) {
    return authFail(error);
  }
}

export async function deleteProduct(form: FormData): Promise<void> {
  try {
    await requirePermission("product.delete");
    const id = fd(form, "id");
    if (!id) return;
    // Köhnə müraciətlərdəki ad və qiymət surəti qalır (productId null olur).
    const images = await prisma.productImage.findMany({
      where: { productId: id },
      select: { url: true },
    });
    await prisma.product.delete({ where: { id } });
    await removeUnusedImages(images.map((i) => i.url));
    refreshStorefront();
  } catch (error) {
    console.error("[admin/deleteProduct]", error);
    return;
  }
  redirect("/admin/products");
}

/* -------------------------------------------------------------------------- */
/*                                şəkil yükləmə                               */
/* -------------------------------------------------------------------------- */

export type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/** Məhsul, brend, kateqoriya, kolleksiya və banner şəkilləri (publik). */
export async function uploadProductImage(form: FormData): Promise<UploadResult> {
  try {
    await requirePermission("product.write");

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: t.errors.required };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, message: "Şəklin ölçüsü 4 MB-dan çox ola bilməz." };
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const kind = detectImage(buf);
    if (!kind) {
      return { ok: false, message: "Yalnız JPEG, PNG, WebP və AVIF şəkilləri qəbul olunur." };
    }

    return { ok: true, url: await saveProductImage(buf, kind) };
  } catch (error) {
    const failed = authFail(error);
    return { ok: false, message: failed.message ?? t.errors.generalBody };
  }
}

/**
 * Yükləndikdən sonra saxlanmadan formadan çıxarılan şəkli publik anbardan silir.
 * Bazada istifadə olunan şəklə toxunmur.
 */
export async function discardUploadedImage(url: string): Promise<void> {
  try {
    await requirePermission("product.write");
    if (typeof url !== "string") return;
    await removeUnusedImages([url]);
  } catch (error) {
    console.error("[admin/discardUploadedImage]", error);
  }
}

/* -------------------------------------------------------------------------- */
/*                              CSV ilə idxal                                 */
/* -------------------------------------------------------------------------- */

const CSV_MAX_BYTES = 1024 * 1024;
const CSV_MAX_ROWS = 300;

/** Excel-in ";" , "," və tab ayırıcılarını, dırnaqlı və çoxsətirli xanaları oxuyur */
function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = [";", ",", "\t"].reduce((best, d) =>
    firstLine.split(d).length > firstLine.split(best).length ? d : best,
  );

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  const endRow = () => {
    row.push(cell.trim());
    cell = "";
    if (row.some((c) => c !== "")) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") endRow();
    else if (ch !== "\r") cell += ch;
  }
  endRow();
  return rows;
}

const headerKey = (name: string) => slugify(name).replace(/-/g, "_");

/** İstisna mətni istifadəçiyə sətir səbəbi kimi göstərilir */
class RowError extends Error {}

async function findOrCreateTaxonomy(
  table: "brand" | "category",
  name: string,
): Promise<{ id: string; name: string }> {
  const slug = slugify(name);
  const where = {
    OR: [
      { name: { equals: name, mode: "insensitive" as const } },
      ...(slug ? [{ slug }] : []),
    ],
  };
  const select = { id: true, name: true };

  if (table === "brand") {
    const found = await prisma.brand.findFirst({ where, select });
    if (found) return found;
    return prisma.brand.create({
      data: { name, slug: await uniqueSlug("brand", slug) },
      select,
    });
  }
  const found = await prisma.category.findFirst({ where, select });
  if (found) return found;
  return prisma.category.create({
    data: { name, slug: await uniqueSlug("category", slug) },
    select,
  });
}

export async function importProductsCsv(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("product.write");

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: t.errors.required };
    }
    if (file.size > CSV_MAX_BYTES) {
      return { ok: false, message: "CSV faylı 1 MB-dan böyük ola bilməz." };
    }

    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      return {
        ok: false,
        message: "Fayl UTF-8 deyil. Excel-də “CSV UTF-8” formatında yadda saxlayın.",
      };
    }

    const rows = parseCsv(text);
    if (rows.length < 2) return { ok: false, message: "CSV boşdur və ya başlıq sətri yoxdur." };
    if (rows.length - 1 > CSV_MAX_ROWS) {
      return { ok: false, message: `Bir dəfəyə ən çox ${CSV_MAX_ROWS} sətir idxal olunur.` };
    }

    const header = rows[0].map(headerKey);
    // Sondakı boş xanalar (Excel) sayılmır
    const width = (cells: string[]) => cells.findLastIndex((c) => c !== "") + 1;
    const columns = width(rows[0]);
    const missing = ["brend", "model", "qiymet", "kredit_qiymet"].filter(
      (name) => !header.includes(name),
    );
    if (missing.length) {
      return { ok: false, message: `Mütləq sütunlar yoxdur: ${missing.join(", ")}.` };
    }

    let okCount = 0;
    const failures: string[] = [];

    for (const [index, cells] of rows.slice(1).entries()) {
      const line = index + 2;
      try {
        // Artıq xana adətən dırnaqsız onluq ədəddir — sütunlar sürüşərək səhv qiymət yazılmasın.
        if (width(cells) > columns) {
          throw new RowError(
            "xanaların sayı başlıqdan çoxdur. Onluq ədədi dırnağa alın və ya “;” ayırıcısından istifadə edin",
          );
        }
        const pick = (name: string) => {
          const i = header.indexOf(name);
          return i >= 0 ? (cells[i] ?? "").trim() : "";
        };
        const text80 = (name: string) => pick(name).slice(0, 80) || null;

        const brandName = pick("brend");
        const model = pick("model");
        if (brandName.length < 2 || brandName.length > 120) throw new RowError("brend adı yanlışdır");
        if (model.length < 2 || model.length > 160) throw new RowError("model adı yanlışdır");

        const price = parsePriceInput(pick("qiymet"));
        if (!price) throw new RowError("qiymet yanlışdır");
        const creditPrice = parsePriceInput(pick("kredit_qiymet"));
        if (!creditPrice) throw new RowError("kredit_qiymet yanlışdır");
        const cashDiscount = parseDiscountInput(pick("endirim"));
        if (cashDiscount === null || cashDiscount >= price) {
          throw new RowError("endirim yanlışdır və ya qiymətdən az deyil");
        }
        const creditDiscount = parseDiscountInput(pick("kredit_endirim"));
        if (creditDiscount === null || creditDiscount >= creditPrice) {
          throw new RowError("kredit_endirim yanlışdır və ya kredit qiymətindən az deyil");
        }

        // Boş ehtiyat = ehtiyat izlənmir (məhsul "yoxdur" kimi görünməsin).
        const stockRaw = pick("ehtiyat");
        const stock = stockRaw === "" ? 0 : Number(stockRaw);
        if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000) {
          throw new RowError("ehtiyat tam ədəd olmalıdır");
        }

        const genderRaw = slugify(pick("cins"));
        const gender =
          GENDERS.find((g) => genderRaw === g.toLowerCase() || genderRaw === slugify(t.gender[g])) ??
          "UNISEX";
        const movementRaw = slugify(pick("mexanizm"));
        const movement = movementRaw
          ? (MOVEMENTS.find(
              (m) => movementRaw === m.toLowerCase() || movementRaw === slugify(t.movement[m]),
            ) ?? null)
          : null;

        const diameter = parseDiameter(pick("diametr"));
        if (diameter === null) throw new RowError("diametr rəqəmlə yazılmalıdır (məs. 42 və ya 42,5)");
        const warranty = Number(pick("zemanet_ay"));

        const images = [
          ...new Set(
            pick("sekil_url")
              .split("|")
              .map((u) => u.trim())
              .filter(Boolean),
          ),
        ].slice(0, 12);
        if (!images.every(isSafeImageUrl)) throw new RowError("sekil_url https:// ilə başlamalıdır");

        const brand = await findOrCreateTaxonomy("brand", brandName);
        const duplicate = await prisma.product.findFirst({
          where: { brandId: brand.id, model: { equals: model, mode: "insensitive" } },
          select: { id: true },
        });
        if (duplicate) throw new RowError(`“${brand.name} ${model}” artıq mövcuddur`);

        const categoryName = pick("kateqoriya").slice(0, 120);
        const category = categoryName
          ? await findOrCreateTaxonomy("category", categoryName)
          : null;

        await prisma.product.create({
          data: {
            slug: await uniqueSlug("product", slugify(`${brand.name} ${model}`)),
            model,
            brandId: brand.id,
            categoryId: category?.id ?? null,
            priceQepik: price,
            cashDiscountQepik: cashDiscount,
            finalPriceQepik: applyDiscount(price, cashDiscount),
            creditPriceQepik: creditPrice,
            creditDiscountQepik: creditDiscount,
            stock,
            trackStock: stockRaw !== "",
            gender,
            movement,
            caseDiameterMm: diameter ? Number(diameter) : null,
            caseMaterial: text80("korpus"),
            strapMaterial: text80("qayis"),
            glassType: text80("suse"),
            waterResistance: text80("su"),
            dialColor: text80("siferblat"),
            warrantyMonths:
              Number.isInteger(warranty) && warranty > 0 && warranty <= 600 ? warranty : null,
            images: {
              create: images.map((url, i) => ({
                url,
                alt: `${brand.name} ${model} ${i + 1}`,
                sortOrder: i,
              })),
            },
          },
        });

        okCount++;
      } catch (rowError) {
        if (rowError instanceof RowError) {
          failures.push(`Sətir ${line}: ${rowError.message}`);
        } else {
          console.error("[csv-row]", rowError);
          failures.push(`Sətir ${line}: yadda saxlanılmadı`);
        }
      }
    }

    refreshStorefront();
    return {
      ok: okCount > 0 && failures.length === 0,
      message: `${okCount} məhsul əlavə edildi, ${failures.length} sətir buraxıldı.`,
      details: failures.slice(0, 20),
    };
  } catch (error) {
    return authFail(error);
  }
}

/* -------------------------------------------------------------------------- */
/*                         brend / kateqoriya / kolleksiya                    */
/* -------------------------------------------------------------------------- */

/** Məhsul formasından çıxmadan brend və ya kateqoriya yaratmaq */
export async function quickCreateTaxonomy(
  kind: "brand" | "category",
  name: string,
): Promise<{ ok: true; id: string; name: string } | { ok: false; message: string }> {
  try {
    await requirePermission("content.write");
    if (kind !== "brand" && kind !== "category") return { ok: false, message: t.errors.generalBody };

    const clean = typeof name === "string" ? name.trim() : "";
    if (clean.length < 2) return { ok: false, message: t.errors.tooShort(2) };
    if (clean.length > 120) return { ok: false, message: t.errors.tooLong(120) };

    const row = await findOrCreateTaxonomy(kind, clean);
    refreshStorefront();
    return { ok: true, id: row.id, name: row.name };
  } catch (error) {
    return { ok: false, message: authFail(error).message ?? t.errors.generalBody };
  }
}

/** Ad müqayisəsi: böyük/kiçik hərf və artıq boşluqlar nəzərə alınmır */
const nameKey = (name: string) =>
  name.trim().replace(/\s+/g, " ").replace(/İ/g, "i").toLowerCase();

/**
 * Eyni adlı başqa brend/kateqoriya varmı. Redaktədə ad dəyişməyibsə yoxlanmır ki,
 * əvvəldən təkrarlanmış qeydləri düzəltmək və ya deaktiv etmək mümkün olsun.
 */
async function isNameTaken(table: "brand" | "category", name: string, id?: string) {
  const select = { id: true, name: true };
  const rows =
    table === "brand"
      ? await prisma.brand.findMany({ select })
      : await prisma.category.findMany({ select });
  const key = nameKey(name);
  const current = rows.find((row) => row.id === id);
  if (current && nameKey(current.name) === key) return false;
  return rows.some((row) => row.id !== id && nameKey(row.name) === key);
}

export async function saveBrand(_prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  try {
    await requirePermission("content.write");
    const parsed = brandSchema.safeParse({
      id: fd(form, "id"),
      name: fd(form, "name"),
      slug: fd(form, "slug"),
      country: fd(form, "country"),
      logoUrl: fd(form, "logoUrl"),
      description: fd(form, "description"),
      sortOrder: fd(form, "sortOrder") || "0",
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success) return invalid(fieldErrors(parsed.error));

    const d = parsed.data;
    if (d.logoUrl && !isSafeImageUrl(d.logoUrl)) return invalid({ logoUrl: IMAGE_URL_MESSAGE });
    if (await isNameTaken("brand", d.name, d.id)) {
      return invalid({ name: "Bu adlı brend artıq var." });
    }

    const slug = await uniqueSlug("brand", slugify(d.slug ? d.slug : d.name), d.id);
    const data = {
      name: d.name,
      slug,
      country: d.country ?? null,
      logoUrl: d.logoUrl ?? null,
      description: d.description ?? null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };

    const previous = d.id
      ? await prisma.brand.findUnique({ where: { id: d.id }, select: { logoUrl: true } })
      : null;
    if (d.id) await prisma.brand.update({ where: { id: d.id }, data });
    else await prisma.brand.create({ data });
    if (previous && previous.logoUrl !== data.logoUrl) await removeUnusedImages([previous.logoUrl]);

    refreshStorefront();
    return { ok: true, message: t.admin.brands.saved };
  } catch (error) {
    return authFail(error);
  }
}

export async function deleteBrand(form: FormData): Promise<void> {
  try {
    await requirePermission("content.delete");
    const id = fd(form, "id");
    if (!id) return;
    const row = await prisma.brand.findUnique({ where: { id }, select: { logoUrl: true } });
    await prisma.brand.deleteMany({ where: { id, products: { none: {} } } });
    await removeUnusedImages([row?.logoUrl]);
    refreshStorefront();
  } catch (error) {
    console.error("[admin/deleteBrand]", error);
  }
}

export async function saveCategory(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("content.write");
    const parsed = categorySchema.safeParse({
      id: fd(form, "id"),
      name: fd(form, "name"),
      slug: fd(form, "slug"),
      description: fd(form, "description"),
      imageUrl: fd(form, "imageUrl"),
      sortOrder: fd(form, "sortOrder") || "0",
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success) return invalid(fieldErrors(parsed.error));

    const d = parsed.data;
    if (d.imageUrl && !isSafeImageUrl(d.imageUrl)) return invalid({ imageUrl: IMAGE_URL_MESSAGE });
    if (await isNameTaken("category", d.name, d.id)) {
      return invalid({ name: "Bu adlı kateqoriya artıq var." });
    }

    const slug = await uniqueSlug("category", slugify(d.slug ? d.slug : d.name), d.id);
    const data = {
      name: d.name,
      slug,
      description: d.description ?? null,
      imageUrl: d.imageUrl ?? null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };

    const previous = d.id
      ? await prisma.category.findUnique({ where: { id: d.id }, select: { imageUrl: true } })
      : null;
    if (d.id) await prisma.category.update({ where: { id: d.id }, data });
    else await prisma.category.create({ data });
    if (previous && previous.imageUrl !== data.imageUrl) await removeUnusedImages([previous.imageUrl]);

    refreshStorefront();
    return { ok: true, message: t.admin.categories.saved };
  } catch (error) {
    return authFail(error);
  }
}

export async function deleteCategory(form: FormData): Promise<void> {
  try {
    await requirePermission("content.delete");
    const id = fd(form, "id");
    if (!id) return;
    const row = await prisma.category.findUnique({ where: { id }, select: { imageUrl: true } });
    await prisma.category.deleteMany({ where: { id, products: { none: {} } } });
    await removeUnusedImages([row?.imageUrl]);
    refreshStorefront();
  } catch (error) {
    console.error("[admin/deleteCategory]", error);
  }
}

export async function saveCollection(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("content.write");
    const parsed = collectionSchema.safeParse({
      id: fd(form, "id"),
      name: fd(form, "name"),
      slug: fd(form, "slug"),
      tagline: fd(form, "tagline"),
      description: fd(form, "description"),
      imageUrl: fd(form, "imageUrl"),
      sortOrder: fd(form, "sortOrder") || "0",
      isFeatured: fd(form, "isFeatured"),
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success) return invalid(fieldErrors(parsed.error));

    const d = parsed.data;
    if (d.imageUrl && !isSafeImageUrl(d.imageUrl)) return invalid({ imageUrl: IMAGE_URL_MESSAGE });

    const slug = await uniqueSlug("collection", slugify(d.slug ? d.slug : d.name), d.id);
    const data = {
      name: d.name,
      slug,
      tagline: d.tagline ?? null,
      description: d.description ?? null,
      imageUrl: d.imageUrl ?? null,
      sortOrder: d.sortOrder,
      isFeatured: d.isFeatured,
      isActive: d.isActive,
    };

    const previous = d.id
      ? await prisma.collection.findUnique({ where: { id: d.id }, select: { imageUrl: true } })
      : null;
    if (d.id) await prisma.collection.update({ where: { id: d.id }, data });
    else await prisma.collection.create({ data });
    if (previous && previous.imageUrl !== data.imageUrl) await removeUnusedImages([previous.imageUrl]);

    refreshStorefront();
    return { ok: true, message: t.admin.collections.saved };
  } catch (error) {
    return authFail(error);
  }
}

export async function deleteCollection(form: FormData): Promise<void> {
  try {
    await requirePermission("content.delete");
    const id = fd(form, "id");
    if (!id) return;
    const row = await prisma.collection.delete({ where: { id } });
    await removeUnusedImages([row.imageUrl]);
    refreshStorefront();
  } catch (error) {
    console.error("[admin/deleteCollection]", error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                   banner                                   */
/* -------------------------------------------------------------------------- */

export async function saveBanner(_prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  try {
    await requirePermission("content.write");
    const parsed = bannerSchema.safeParse({
      id: fd(form, "id"),
      slot: fd(form, "slot") ?? "HERO",
      title: fd(form, "title"),
      subtitle: fd(form, "subtitle"),
      imageUrl: fd(form, "imageUrl"),
      ctaLabel: fd(form, "ctaLabel"),
      ctaHref: fd(form, "ctaHref"),
      sortOrder: fd(form, "sortOrder") || "0",
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success) return invalid(fieldErrors(parsed.error));

    const d = parsed.data;
    if (d.imageUrl && !isSafeImageUrl(d.imageUrl)) return invalid({ imageUrl: IMAGE_URL_MESSAGE });
    // "javascript:" və "//başqa-sayt" tipli linklər qəbul edilmir.
    if (d.ctaHref && !/^(https:\/\/|\/(?![/\\]))/.test(d.ctaHref)) {
      return invalid({ ctaHref: "Link / və ya https:// ilə başlamalıdır." });
    }

    const data = {
      slot: d.slot,
      title: d.title ?? null,
      subtitle: d.subtitle ?? null,
      imageUrl: d.imageUrl ?? null,
      ctaLabel: d.ctaLabel ?? null,
      ctaHref: d.ctaHref ?? null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };

    const previous = d.id
      ? await prisma.banner.findUnique({ where: { id: d.id }, select: { imageUrl: true } })
      : null;
    if (d.id) await prisma.banner.update({ where: { id: d.id }, data });
    else await prisma.banner.create({ data });
    if (previous && previous.imageUrl !== data.imageUrl) await removeUnusedImages([previous.imageUrl]);

    refreshStorefront();
    return { ok: true, message: t.admin.banners.saved };
  } catch (error) {
    return authFail(error);
  }
}

export async function deleteBanner(form: FormData): Promise<void> {
  try {
    await requirePermission("content.delete");
    const id = fd(form, "id");
    if (!id) return;
    const row = await prisma.banner.delete({ where: { id } });
    await removeUnusedImages([row.imageUrl]);
    refreshStorefront();
  } catch (error) {
    console.error("[admin/deleteBanner]", error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                  səhifələr                                 */
/* -------------------------------------------------------------------------- */

export async function saveSitePage(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("content.write");
    const parsed = sitePageSchema.safeParse({
      slug: fd(form, "slug"),
      title: fd(form, "title"),
      body: fd(form, "body"),
      isDraft: fd(form, "isDraft"),
    });
    if (!parsed.success) return invalid(fieldErrors(parsed.error));

    const d = parsed.data;
    if (!(SITE_PAGE_SLUGS as readonly string[]).includes(d.slug)) {
      return { ok: false, message: t.errors.generalBody };
    }

    await prisma.sitePage.upsert({
      where: { slug: d.slug },
      create: { slug: d.slug, title: d.title, body: d.body, isDraft: d.isDraft },
      update: { title: d.title, body: d.body, isDraft: d.isDraft },
    });

    refreshStorefront();
    return { ok: true, message: t.admin.sitePages.saved };
  } catch (error) {
    return authFail(error);
  }
}

/* -------------------------------------------------------------------------- */
/*                            admin istifadəçilər                             */
/* -------------------------------------------------------------------------- */

/** Verilən hesabdan başqa aktiv super admin varmı */
async function hasOtherSuperadmin(id: string): Promise<boolean> {
  const count = await prisma.adminUser.count({
    where: { role: "SUPERADMIN", isActive: true, id: { not: id } },
  });
  return count > 0;
}

export async function saveAdminUser(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    const me = await requirePermission("user.write");

    const parsed = adminUserSchema.safeParse({
      id: fd(form, "id"),
      fullName: fd(form, "fullName"),
      email: fd(form, "email")?.trim(),
      role: fd(form, "role") ?? "VIEWER",
      password: fd(form, "password"),
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success) return invalid(fieldErrors(parsed.error));

    const d = parsed.data;

    if (!d.id && !d.password) {
      return invalid({ password: "Yeni istifadəçi üçün şifrə yazın (ən azı 8 simvol)." });
    }
    // bcrypt 72 baytdan sonrasını nəzərə almır
    if (d.password && Buffer.byteLength(d.password) > 72) {
      return invalid({ password: t.errors.tooLong(72) });
    }

    if (d.id === me.id && !d.isActive) {
      return invalid({ isActive: "Öz hesabınızı deaktiv edə bilməzsiniz." });
    }

    // Son SUPERADMIN qorunur
    if (d.id && (d.role !== "SUPERADMIN" || !d.isActive)) {
      const existing = await prisma.adminUser.findUnique({
        where: { id: d.id },
        select: { role: true },
      });
      if (existing?.role === "SUPERADMIN" && !(await hasOtherSuperadmin(d.id))) {
        return { ok: false, message: t.admin.users.lastSuperadmin };
      }
    }

    const base = {
      fullName: d.fullName,
      email: d.email.toLowerCase(),
      role: d.role,
      isActive: d.isActive,
      // Yadda saxlamaq səhv cəhdlərdən yaranan kilidi də açır
      failedLogins: 0,
      lockedUntil: null,
    };
    const passwordHash = d.password ? await hashPassword(d.password) : undefined;

    if (d.id) {
      const saved = await prisma.adminUser.update({
        where: { id: d.id },
        data: passwordHash ? { ...base, passwordHash } : base,
      });
      // Öz hesabını dəyişən admin sistemdən atılmasın: sessiya yenidən verilir.
      if (saved.id === me.id) {
        await setSessionCookie({
          id: saved.id,
          email: saved.email,
          fullName: saved.fullName,
          role: saved.role,
          pv: passwordVersion(saved.passwordHash),
        });
      }
    } else {
      await prisma.adminUser.create({
        data: { ...base, passwordHash: passwordHash as string },
      });
    }

    revalidatePath("/admin", "layout");
    return { ok: true, message: t.admin.users.saved };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return invalid({ email: "Bu e-poçt artıq istifadə olunur." });
    }
    return authFail(error);
  }
}

export async function deleteAdminUser(form: FormData): Promise<void> {
  try {
    const me = await requirePermission("user.delete");
    const id = fd(form, "id");
    if (!id || id === me.id) return;

    const target = await prisma.adminUser.findUnique({
      where: { id },
      select: { role: true },
    });
    if (!target) return;
    if (target.role === "SUPERADMIN" && !(await hasOtherSuperadmin(id))) return;

    await prisma.adminUser.delete({ where: { id } });
    revalidatePath("/admin/users");
  } catch (error) {
    console.error("[admin/deleteUser]", error);
  }
}
