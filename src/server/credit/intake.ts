import type { PaymentType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { applyDiscount } from "@/lib/credit";
import { shopConfig } from "@/lib/config";
import type { CashOrderInput } from "@/lib/validators";
import { MAX_IMAGE_BYTES, deletePrivateDocument, detectImage, type ImageKind } from "@/lib/storage";

/**
 * Sorğu qəbulunun ortaq hissəsi (hesablı səbət və satıcı forması) — YALNIZ server.
 * "use server" deyil: bu funksiyalar klientdən çağırıla bilməz.
 */

export type CartFailure = { ok: false; code: "cart"; message: string; errors?: undefined };

const cartFailure = (message: string): CartFailure => ({ ok: false, code: "cart", message });

export type Line = {
  productId: string;
  brandName: string;
  modelName: string;
  slug: string;
  imageUrl: string | null;
  cashPriceQepik: number;
  creditPriceQepik: number;
  quantity: number;
};

export type Priced = { lines: Line[]; cashTotalQepik: number; creditTotalQepik: number };

export function readPayload(value: FormDataEntryValue | null): Record<string, unknown> {
  if (typeof value !== "string" || value.length > 20_000) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function readImage(
  value: FormDataEntryValue | null,
  side: string,
): Promise<{ ok: true; buf: Buffer; kind: ImageKind } | { ok: false; message: string }> {
  if (!value || typeof value === "string" || value.size === 0) {
    return { ok: false, message: `Vəsiqənin ${side} üzünün şəklini əlavə edin.` };
  }
  if (value.size > MAX_IMAGE_BYTES) {
    return { ok: false, message: "Şəkil çox böyükdür. Başqa şəkil seçin." };
  }
  const buf = Buffer.from(await value.arrayBuffer());
  const kind = detectImage(buf);
  if (!kind) {
    return { ok: false, message: "Fayl şəkil kimi oxunmadı. JPG və ya PNG seçin." };
  }
  return { ok: true, buf, kind };
}

/** Qiymət və ehtiyat yalnız bazadan götürülür — klientdəki rəqəmlərə etibar edilmir. */
export async function priceItems(
  items: CashOrderInput["items"],
  paymentType: PaymentType,
): Promise<Priced | CartFailure> {
  const wanted = new Map<string, number>();
  for (const item of items) wanted.set(item.slug, (wanted.get(item.slug) ?? 0) + item.quantity);

  const products = await prisma.product.findMany({
    where: { slug: { in: [...wanted.keys()] }, isActive: true },
    select: {
      id: true,
      slug: true,
      model: true,
      priceQepik: true,
      cashDiscountQepik: true,
      creditPriceQepik: true,
      creditDiscountQepik: true,
      stock: true,
      trackStock: true,
      brand: { select: { name: true } },
      images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const lines: Line[] = [];
  for (const [slug, quantity] of wanted) {
    const p = bySlug.get(slug);
    if (!p) {
      return cartFailure("Səbətdəki bəzi saatlar artıq satışda deyil. Səbəti yoxlayın.");
    }
    if (quantity > shopConfig.maxQuantityPerLine) {
      return cartFailure(`Bir modeldən ən çox ${shopConfig.maxQuantityPerLine} ədəd seçmək olar.`);
    }
    if (p.trackStock && p.stock < quantity) {
      return cartFailure(p.stock > 0
          ? `${p.brand.name} ${p.model}: anbarda cəmi ${p.stock} ədəd qalıb.`
          : `${p.brand.name} ${p.model} artıq bitib.`,
      );
    }
    lines.push({
      productId: p.id,
      brandName: p.brand.name,
      modelName: p.model,
      slug: p.slug,
      imageUrl: p.images[0]?.url ?? null,
      cashPriceQepik: applyDiscount(p.priceQepik, p.cashDiscountQepik),
      creditPriceQepik: applyDiscount(p.creditPriceQepik, p.creditDiscountQepik),
      quantity,
    });
  }

  const cashTotalQepik = lines.reduce((s, l) => s + l.cashPriceQepik * l.quantity, 0);
  const creditTotalQepik = lines.reduce((s, l) => s + l.creditPriceQepik * l.quantity, 0);
  if (paymentType === "CREDIT" ? creditTotalQepik <= 0 : cashTotalQepik <= 0) {
    return cartFailure("Səbətdəki məhsulun qiyməti təyin edilməyib. Bizimlə əlaqə saxlayın.");
  }
  return { lines, cashTotalQepik, creditTotalQepik };
}

export async function removeDocuments(keys: string[]) {
  const results = await Promise.allSettled(keys.map((k) => deletePrivateDocument(k)));
  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error("[credit-request] fayl silinmədi", keys[i], r.reason);
    }
  });
}
