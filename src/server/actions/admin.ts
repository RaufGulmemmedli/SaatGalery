"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requirePermission } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  bannerSchema,
  brandSchema,
  categorySchema,
  collectionSchema,
  discountSchema,
  fieldErrors,
  orderStatusSchema,
  productSchema,
  sitePageSchema,
  adminUserSchema,
  type FieldErrors,
} from "@/lib/validators";
import { resetCatalogCache } from "@/lib/queries";
import { slugify } from "@/lib/utils";
import { t } from "@/lib/i18n";

export type AdminFormState = {
  ok?: boolean;
  message?: string;
  errors?: FieldErrors;
};

function authFail(error: unknown): AdminFormState {
  if (error instanceof AuthError) {
    return { ok: false, message: t.admin.noPermission };
  }
  console.error("[admin]", error);
  return { ok: false, message: t.errors.generalBody };
}

/** FormData-dan checkbox/text/çoxlu dəyər oxuma */
function fd(form: FormData, key: string): string | undefined {
  const v = form.get(key);
  return typeof v === "string" ? v : undefined;
}
function fdAll(form: FormData, key: string): string[] {
  return form.getAll(key).filter((v): v is string => typeof v === "string" && v.length > 0);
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

    const parsed = productSchema.safeParse({
      id: fd(form, "id"),
      model: fd(form, "model"),
      slug: fd(form, "slug"),
      reference: fd(form, "reference"),
      brandId: fd(form, "brandId"),
      categoryId: fd(form, "categoryId"),
      priceQepik: fd(form, "price") ?? "",
      oldPriceQepik: fd(form, "oldPrice"),
      stock: fd(form, "stock") ?? "0",
      trackStock: fd(form, "trackStock"),
      gender: fd(form, "gender") ?? "UNISEX",
      shortDesc: fd(form, "shortDesc"),
      description: fd(form, "description"),
      movement: fd(form, "movement") ?? "",
      caseDiameterMm: fd(form, "caseDiameterMm"),
      caseMaterial: fd(form, "caseMaterial"),
      strapMaterial: fd(form, "strapMaterial"),
      glassType: fd(form, "glassType"),
      waterResistance: fd(form, "waterResistance"),
      dialColor: fd(form, "dialColor"),
      warrantyMonths: fd(form, "warrantyMonths"),
      isNew: fd(form, "isNew"),
      isBestseller: fd(form, "isBestseller"),
      isActive: fd(form, "isActive"),
      isDemo: fd(form, "isDemo"),
      metaTitle: fd(form, "metaTitle"),
      metaDescription: fd(form, "metaDescription"),
      images: fdAll(form, "images"),
      collectionIds: fdAll(form, "collectionIds"),
    });

    if (!parsed.success) {
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };
    }

    const d = parsed.data;
    const slug = await uniqueSlug("product", d.slug ? slugify(d.slug) : slugify(d.model), d.id);

    const data = {
      model: d.model,
      slug,
      reference: d.reference ?? null,
      brandId: d.brandId,
      categoryId: d.categoryId || null,
      priceQepik: d.priceQepik,
      oldPriceQepik: d.oldPriceQepik ?? null,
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
      isDemo: d.isDemo,
      metaTitle: d.metaTitle ?? null,
      metaDescription: d.metaDescription ?? null,
    };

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
            alt: `${d.model} ${i + 1}`,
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

    resetCatalogCache();
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath(`/product/${slug}`);

    if (!d.id) newId = productId;
  } catch (error) {
    return authFail(error);
  }

  if (newId) redirect(`/admin/products/${newId}`);
  return { ok: true, message: t.admin.products.saved };
}

export async function deleteProduct(form: FormData): Promise<void> {
  try {
    await requirePermission("product.delete");
    const id = fd(form, "id");
    if (!id) return;
    await prisma.product.delete({ where: { id } });
    resetCatalogCache();
    revalidatePath("/admin/products");
    revalidatePath("/shop");
  } catch (error) {
    console.error("[admin/deleteProduct]", error);
    return;
  }
  redirect("/admin/products");
}

/** Demo işarəli bütün məlumatı silir — real inventara toxunmur. */
export async function deleteDemoData(): Promise<AdminFormState> {
  try {
    await requirePermission("product.delete");
    await prisma.$transaction([
      prisma.product.deleteMany({ where: { isDemo: true } }),
      prisma.collection.deleteMany({ where: { isDemo: true } }),
      prisma.category.deleteMany({ where: { isDemo: true, products: { none: {} } } }),
      prisma.brand.deleteMany({ where: { isDemo: true, products: { none: {} } } }),
    ]);
    resetCatalogCache();
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return { ok: true, message: t.admin.products.deleted };
  } catch (error) {
    return authFail(error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                şəkil yükləmə                               */
/* -------------------------------------------------------------------------- */

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

export type UploadResult = { ok: true; url: string } | { ok: false; message: string };

/**
 * Şəkli `public/uploads` qovluğuna yazır.
 * Qeyd: serverless hostinqdə (Vercel) disk yazıla bilmir — orada S3/Cloudinary
 * kimi obyekt saxlayıcısına keçmək lazımdır (README-də göstərilib).
 */
export async function uploadProductImage(form: FormData): Promise<UploadResult> {
  try {
    await requirePermission("product.write");

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, message: t.errors.required };
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return { ok: false, message: "Yalnız JPEG, PNG, WebP və AVIF qəbul olunur." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, message: "Şəklin ölçüsü 6 MB-dan çox ola bilməz." };
    }

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : file.type === "image/avif"
            ? "avif"
            : "jpg";

    const name = `${randomUUID()}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

    return { ok: true, url: `/uploads/${name}` };
  } catch (error) {
    console.error("[admin/upload]", error);
    return { ok: false, message: t.errors.generalBody };
  }
}

/* -------------------------------------------------------------------------- */
/*                              CSV ilə idxal                                 */
/* -------------------------------------------------------------------------- */

/** Qəbul olunan CSV sütun adları (bax: t.admin.products.importHint) */
type CsvHeader =
  | "brend"
  | "model"
  | "qiymet"
  | "kohne_qiymet"
  | "ehtiyat"
  | "cins"
  | "kateqoriya"
  | "mexanizm"
  | "diametr"
  | "korpus"
  | "qayis"
  | "suse"
  | "su"
  | "siferblat"
  | "zemanet_ay"
  | "sekil_url";

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ";" || ch === ",") {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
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

    const text = (await file.text()).replace(/^﻿/, "");
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return { ok: false, message: "CSV boşdur və ya başlıq sətri yoxdur." };

    const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
    const col = (name: CsvHeader) => header.indexOf(name);

    if (col("brend") === -1 || col("model") === -1 || col("qiymet") === -1) {
      return {
        ok: false,
        message: "Mütləq sütunlar yoxdur: brend, model, qiymet.",
      };
    }

    let okCount = 0;
    let failCount = 0;

    for (const line of lines.slice(1)) {
      try {
        const cells = splitCsvLine(line);
        const pick = (name: CsvHeader) => {
          const i = col(name);
          return i >= 0 ? (cells[i] ?? "").trim() : "";
        };

        const brandName = pick("brend");
        const model = pick("model");
        const priceAzn = Number(pick("qiymet").replace(",", "."));
        if (!brandName || !model || !Number.isFinite(priceAzn) || priceAzn < 0) {
          failCount++;
          continue;
        }

        const brandSlug = slugify(brandName);
        const brand = await prisma.brand.upsert({
          where: { slug: brandSlug },
          create: { slug: brandSlug, name: brandName },
          update: {},
        });

        const categoryName = pick("kateqoriya");
        let categoryId: string | null = null;
        if (categoryName) {
          const catSlug = slugify(categoryName);
          const category = await prisma.category.upsert({
            where: { slug: catSlug },
            create: { slug: catSlug, name: categoryName },
            update: {},
          });
          categoryId = category.id;
        }

        const oldPrice = Number(pick("kohne_qiymet").replace(",", "."));
        const stock = Number(pick("ehtiyat"));
        const diameter = Number(pick("diametr").replace(",", "."));
        const warranty = Number(pick("zemanet_ay"));
        const genderRaw = pick("cins").toUpperCase();
        const movementRaw = pick("mexanizm").toUpperCase();
        const imageUrl = pick("sekil_url");

        const slug = await uniqueSlug("product", slugify(`${brandName}-${model}`));

        const created = await prisma.product.create({
          data: {
            slug,
            model,
            brandId: brand.id,
            categoryId,
            priceQepik: Math.round(priceAzn * 100),
            oldPriceQepik:
              Number.isFinite(oldPrice) && oldPrice > 0 ? Math.round(oldPrice * 100) : null,
            stock: Number.isFinite(stock) ? Math.max(0, Math.trunc(stock)) : 0,
            gender: ["MALE", "FEMALE", "UNISEX"].includes(genderRaw)
              ? (genderRaw as "MALE" | "FEMALE" | "UNISEX")
              : "UNISEX",
            movement: [
              "AUTOMATIC",
              "MANUAL",
              "QUARTZ",
              "SOLAR",
              "KINETIC",
              "SMART",
            ].includes(movementRaw)
              ? (movementRaw as "AUTOMATIC" | "MANUAL" | "QUARTZ" | "SOLAR" | "KINETIC" | "SMART")
              : null,
            caseDiameterMm: Number.isFinite(diameter) && diameter > 0 ? diameter : null,
            caseMaterial: pick("korpus") || null,
            strapMaterial: pick("qayis") || null,
            glassType: pick("suse") || null,
            waterResistance: pick("su") || null,
            dialColor: pick("siferblat") || null,
            warrantyMonths:
              Number.isFinite(warranty) && warranty > 0 ? Math.trunc(warranty) : null,
            isActive: true,
            isDemo: false,
          },
        });

        if (imageUrl) {
          await prisma.productImage.create({
            data: { productId: created.id, url: imageUrl, alt: `${brandName} ${model}` },
          });
        }

        okCount++;
      } catch (rowError) {
        console.error("[csv-row]", rowError);
        failCount++;
      }
    }

    resetCatalogCache();
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return { ok: true, message: t.admin.products.importResult(okCount, failCount) };
  } catch (error) {
    return authFail(error);
  }
}

/* -------------------------------------------------------------------------- */
/*                         brend / kateqoriya / kolleksiya                    */
/* -------------------------------------------------------------------------- */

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
      sortOrder: fd(form, "sortOrder") ?? "0",
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    const slug = await uniqueSlug("brand", d.slug ? slugify(d.slug) : slugify(d.name), d.id);
    const data = {
      name: d.name,
      slug,
      country: d.country ?? null,
      logoUrl: d.logoUrl ?? null,
      description: d.description ?? null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };

    if (d.id) await prisma.brand.update({ where: { id: d.id }, data });
    else await prisma.brand.create({ data });

    revalidatePath("/admin/brands");
    revalidatePath("/brands");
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
    await prisma.brand.delete({ where: { id } });
    revalidatePath("/admin/brands");
    revalidatePath("/brands");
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
      sortOrder: fd(form, "sortOrder") ?? "0",
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    const slug = await uniqueSlug("category", d.slug ? slugify(d.slug) : slugify(d.name), d.id);
    const data = {
      name: d.name,
      slug,
      description: d.description ?? null,
      imageUrl: d.imageUrl ?? null,
      sortOrder: d.sortOrder,
      isActive: d.isActive,
    };

    if (d.id) await prisma.category.update({ where: { id: d.id }, data });
    else await prisma.category.create({ data });

    revalidatePath("/admin/categories");
    revalidatePath("/shop");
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
    await prisma.category.delete({ where: { id } });
    revalidatePath("/admin/categories");
    revalidatePath("/shop");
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
      sortOrder: fd(form, "sortOrder") ?? "0",
      isFeatured: fd(form, "isFeatured"),
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    const slug = await uniqueSlug("collection", d.slug ? slugify(d.slug) : slugify(d.name), d.id);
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

    if (d.id) await prisma.collection.update({ where: { id: d.id }, data });
    else await prisma.collection.create({ data });

    revalidatePath("/admin/collections");
    revalidatePath("/collections");
    revalidatePath("/");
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
    await prisma.collection.delete({ where: { id } });
    revalidatePath("/admin/collections");
    revalidatePath("/collections");
  } catch (error) {
    console.error("[admin/deleteCollection]", error);
  }
}

/* -------------------------------------------------------------------------- */
/*                              endirim / banner                              */
/* -------------------------------------------------------------------------- */

export async function saveDiscount(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("discount.write");
    const parsed = discountSchema.safeParse({
      id: fd(form, "id"),
      code: fd(form, "code"),
      type: fd(form, "type") ?? "PERCENT",
      value: fd(form, "value") ?? "0",
      minSubtotalAzn: fd(form, "minSubtotalAzn"),
      maxUses: fd(form, "maxUses"),
      startsAt: fd(form, "startsAt"),
      endsAt: fd(form, "endsAt"),
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    const data = {
      code: d.code,
      type: d.type,
      value: d.type === "PERCENT" ? Math.min(d.value, 100) : d.value * 100,
      minSubtotal: d.minSubtotalAzn ?? 0,
      maxUses: d.maxUses ?? null,
      startsAt: d.startsAt ? new Date(d.startsAt) : null,
      endsAt: d.endsAt ? new Date(d.endsAt) : null,
      isActive: d.isActive,
    };

    if (d.id) await prisma.discount.update({ where: { id: d.id }, data });
    else await prisma.discount.create({ data });

    revalidatePath("/admin/discounts");
    return { ok: true, message: t.admin.discounts.saved };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Bu kod artıq mövcuddur." };
    }
    return authFail(error);
  }
}

export async function deleteDiscount(form: FormData): Promise<void> {
  try {
    await requirePermission("discount.delete");
    const id = fd(form, "id");
    if (!id) return;
    await prisma.discount.delete({ where: { id } });
    revalidatePath("/admin/discounts");
  } catch (error) {
    console.error("[admin/deleteDiscount]", error);
  }
}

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
      sortOrder: fd(form, "sortOrder") ?? "0",
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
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

    if (d.id) await prisma.banner.update({ where: { id: d.id }, data });
    else await prisma.banner.create({ data });

    revalidatePath("/admin/banners");
    revalidatePath("/");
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
    await prisma.banner.delete({ where: { id } });
    revalidatePath("/admin/banners");
    revalidatePath("/");
  } catch (error) {
    console.error("[admin/deleteBanner]", error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                  sifariş                                   */
/* -------------------------------------------------------------------------- */

/**
 * Sifariş statusunu dəyişir.
 * CANCELLED-ə keçid ehtiyatı geri qaytarır; ləğvdən çıxış ehtiyatı yenidən tutur.
 */
export async function updateOrderStatus(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("order.write");

    const parsed = orderStatusSchema.safeParse({
      orderId: fd(form, "orderId"),
      status: fd(form, "status"),
    });
    if (!parsed.success) return { ok: false, message: t.errors.generalBody };

    const { orderId, status } = parsed.data;

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: {
          status: true,
          items: { select: { productId: true, quantity: true } },
        },
      });
      if (!order || order.status === status) return;

      const wasCancelled = order.status === "CANCELLED";
      const willCancel = status === "CANCELLED";

      if (!wasCancelled && willCancel) {
        for (const item of order.items) {
          if (!item.productId) continue;
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { increment: item.quantity },
              salesCount: { decrement: item.quantity },
            },
          });
        }
      } else if (wasCancelled && !willCancel) {
        for (const item of order.items) {
          if (!item.productId) continue;
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: { decrement: item.quantity },
              salesCount: { increment: item.quantity },
            },
          });
        }
      }

      await tx.order.update({ where: { id: orderId }, data: { status } });
    });

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    return { ok: true, message: t.admin.orders.statusUpdated };
  } catch (error) {
    return authFail(error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                   rəylər                                   */
/* -------------------------------------------------------------------------- */

export async function setReviewApproval(form: FormData): Promise<void> {
  try {
    await requirePermission("review.write");
    const id = fd(form, "id");
    const approve = fd(form, "approve") === "1";
    if (!id) return;
    await prisma.review.update({ where: { id }, data: { isApproved: approve } });
    revalidatePath("/admin/reviews");
    revalidatePath("/");
  } catch (error) {
    console.error("[admin/review]", error);
  }
}

export async function deleteReview(form: FormData): Promise<void> {
  try {
    await requirePermission("content.delete");
    const id = fd(form, "id");
    if (!id) return;
    await prisma.review.delete({ where: { id } });
    revalidatePath("/admin/reviews");
    revalidatePath("/");
  } catch (error) {
    console.error("[admin/deleteReview]", error);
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
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    await prisma.sitePage.upsert({
      where: { slug: d.slug },
      create: { slug: d.slug, title: d.title, body: d.body, isDraft: d.isDraft },
      update: { title: d.title, body: d.body, isDraft: d.isDraft },
    });

    revalidatePath("/admin/pages");
    revalidatePath(`/${d.slug}`);
    return { ok: true, message: t.admin.sitePages.saved };
  } catch (error) {
    return authFail(error);
  }
}

/* -------------------------------------------------------------------------- */
/*                            admin istifadəçilər                             */
/* -------------------------------------------------------------------------- */

export async function saveAdminUser(
  _prev: AdminFormState,
  form: FormData,
): Promise<AdminFormState> {
  try {
    await requirePermission("user.write");

    const parsed = adminUserSchema.safeParse({
      id: fd(form, "id"),
      fullName: fd(form, "fullName"),
      email: fd(form, "email"),
      role: fd(form, "role") ?? "VIEWER",
      password: fd(form, "password"),
      isActive: fd(form, "isActive"),
    });
    if (!parsed.success)
      return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };

    const d = parsed.data;

    if (!d.id && !d.password) {
      return { ok: false, message: t.errors.required, errors: { password: t.errors.tooShort(8) } };
    }

    // Son SUPERADMIN qorunur
    if (d.id) {
      const existing = await prisma.adminUser.findUnique({
        where: { id: d.id },
        select: { role: true },
      });
      if (existing?.role === "SUPERADMIN" && (d.role !== "SUPERADMIN" || !d.isActive)) {
        const count = await prisma.adminUser.count({
          where: { role: "SUPERADMIN", isActive: true },
        });
        if (count <= 1) return { ok: false, message: t.admin.users.lastSuperadmin };
      }
    }

    const base = {
      fullName: d.fullName,
      email: d.email.toLowerCase(),
      role: d.role,
      isActive: d.isActive,
    };

    if (d.id) {
      await prisma.adminUser.update({
        where: { id: d.id },
        data: d.password ? { ...base, passwordHash: await hashPassword(d.password) } : base,
      });
    } else {
      await prisma.adminUser.create({
        data: { ...base, passwordHash: await hashPassword(d.password as string) },
      });
    }

    revalidatePath("/admin/users");
    return { ok: true, message: t.admin.users.saved };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Bu e-poçt artıq istifadə olunur." };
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
    if (target?.role === "SUPERADMIN") {
      const count = await prisma.adminUser.count({ where: { role: "SUPERADMIN", isActive: true } });
      if (count <= 1) return;
    }

    await prisma.adminUser.delete({ where: { id } });
    revalidatePath("/admin/users");
  } catch (error) {
    console.error("[admin/deleteUser]", error);
  }
}
