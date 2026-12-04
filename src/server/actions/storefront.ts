"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  checkoutSchema,
  contactSchema,
  newsletterSchema,
  reviewSchema,
  fieldErrors,
  type FieldErrors,
} from "@/lib/validators";
import { getProductsBySlugs } from "@/lib/queries";
import { generateOrderNo, normalizePhone } from "@/lib/utils";
import { shopConfig, paymentConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

export type ActionFailure = { ok: false; message: string; errors?: FieldErrors };
export type ActionResult<T = undefined> = { ok: true; data: T } | ActionFailure;

function fail(message: string, errors?: FieldErrors): ActionFailure {
  return { ok: false, message, errors };
}

/* -------------------------------------------------------------------------- */
/*                                  bülleten                                  */
/* -------------------------------------------------------------------------- */

export async function subscribeNewsletter(formData: FormData): Promise<ActionResult> {
  const parsed = newsletterSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return fail(t.errors.invalidEmail, fieldErrors(parsed.error));

  const email = parsed.data.email.toLowerCase();

  try {
    await prisma.newsletterSubscriber.create({ data: { email } });
    return { ok: true, data: undefined };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail(t.sections.newsletterExists);
    }
    console.error("[newsletter]", error);
    return fail(t.sections.newsletterError);
  }
}

/* -------------------------------------------------------------------------- */
/*                                   əlaqə                                    */
/* -------------------------------------------------------------------------- */

export async function sendContactMessage(formData: FormData): Promise<ActionResult> {
  const parsed = contactSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    body: formData.get("body"),
  });

  if (!parsed.success) return fail(t.errors.generalBody, fieldErrors(parsed.error));

  try {
    await prisma.contactMessage.create({ data: parsed.data });
    return { ok: true, data: undefined };
  } catch (error) {
    console.error("[contact]", error);
    return fail(t.contact.error);
  }
}

/* -------------------------------------------------------------------------- */
/*                                    rəy                                     */
/* -------------------------------------------------------------------------- */

/** Rəy yaradılır, amma `isApproved: false` — admin təsdiqləməyincə saytda görünmür. */
export async function submitReview(formData: FormData): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse({
    productSlug: formData.get("productSlug"),
    authorName: formData.get("authorName"),
    city: formData.get("city"),
    rating: formData.get("rating"),
    body: formData.get("body"),
  });

  if (!parsed.success) return fail(t.errors.generalBody, fieldErrors(parsed.error));

  try {
    const product = parsed.data.productSlug
      ? await prisma.product.findUnique({
          where: { slug: parsed.data.productSlug },
          select: { id: true },
        })
      : null;

    await prisma.review.create({
      data: {
        productId: product?.id ?? null,
        authorName: parsed.data.authorName,
        city: parsed.data.city ?? null,
        rating: parsed.data.rating,
        body: parsed.data.body,
        isApproved: false,
      },
    });
    return { ok: true, data: undefined };
  } catch (error) {
    console.error("[review]", error);
    return fail(t.errors.generalBody);
  }
}

/* -------------------------------------------------------------------------- */
/*                          səbətin serverdə yoxlanması                       */
/* -------------------------------------------------------------------------- */

export type FreshLine = {
  slug: string;
  priceQepik: number;
  stock: number;
  trackStock: boolean;
};

/** Səbətdəki məhsulların cari qiymət/ehtiyatını qaytarır (klient uyğunlaşdırır) */
export async function fetchFreshCartLines(slugs: string[]): Promise<FreshLine[]> {
  if (!slugs.length) return [];
  try {
    const rows = await prisma.product.findMany({
      where: { slug: { in: slugs.slice(0, 50) }, isActive: true },
      select: { slug: true, priceQepik: true, stock: true, trackStock: true },
    });
    return rows;
  } catch (error) {
    console.error("[cart/fresh]", error);
    return [];
  }
}

/** Seçilmişlər / son baxılanlar üçün məhsul kartları */
export async function fetchProductsBySlugs(slugs: string[]) {
  return getProductsBySlugs(slugs);
}

/* -------------------------------------------------------------------------- */
/*                                  sifariş                                   */
/* -------------------------------------------------------------------------- */

export type CreateOrderResult = ActionResult<{ orderNo: string }>;

/**
 * Sifarişi yaradır.
 *
 * TƏHLÜKƏSİZLİK: klientdən gələn qiymətə ƏSLA etibar edilmir.
 * Qiymət, ehtiyat, endirim və çatdırılma haqqı burada — serverdə — yenidən hesablanır.
 * Ehtiyat azaldılması və sifariş yaradılması bir tranzaksiyadadır.
 */
export async function createOrder(input: unknown): Promise<CreateOrderResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: t.errors.generalBody, errors: fieldErrors(parsed.error) };
  }

  const data = parsed.data;

  // Ödəniş üsulu serverdə də yoxlanılır — deaktiv üsul qəbul edilmir.
  const methodEnabled =
    (data.paymentMethod === "CASH_ON_DELIVERY" && paymentConfig.cashOnDelivery) ||
    (data.paymentMethod === "BANK_TRANSFER" && paymentConfig.bankTransfer) ||
    (data.paymentMethod === "CARD_ONLINE" && paymentConfig.cardOnline);

  if (!methodEnabled) {
    return { ok: false, message: t.checkout.cardDisabled };
  }

  // Onlayn kart: real provayder inteqrasiyası olmadan "ödənildi" statusu VERİLMİR.
  if (data.paymentMethod === "CARD_ONLINE") {
    return { ok: false, message: t.checkout.cardDisabled };
  }

  try {
    const slugs = data.items.map((i) => i.slug);
    const products = await prisma.product.findMany({
      where: { slug: { in: slugs }, isActive: true },
      select: {
        id: true,
        slug: true,
        model: true,
        priceQepik: true,
        stock: true,
        trackStock: true,
        brand: { select: { name: true } },
        images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      },
    });

    const bySlug = new Map(products.map((p) => [p.slug, p]));

    type Line = {
      productId: string;
      brandName: string;
      modelName: string;
      slug: string;
      imageUrl: string | null;
      priceQepik: number;
      quantity: number;
      lineQepik: number;
      trackStock: boolean;
    };

    const lines: Line[] = [];

    for (const item of data.items) {
      const p = bySlug.get(item.slug);
      if (!p) return { ok: false, message: t.cart.removedUnavailable };

      if (p.trackStock && p.stock < item.quantity) {
        return { ok: false, message: t.cart.stockAdjusted };
      }

      lines.push({
        productId: p.id,
        brandName: p.brand.name,
        modelName: p.model,
        slug: p.slug,
        imageUrl: p.images[0]?.url ?? null,
        priceQepik: p.priceQepik,
        quantity: item.quantity,
        lineQepik: p.priceQepik * item.quantity,
        trackStock: p.trackStock,
      });
    }

    const subtotalQepik = lines.reduce((s, l) => s + l.lineQepik, 0);
    if (subtotalQepik <= 0) return { ok: false, message: t.checkout.emptyCart };

    // --- endirim kodu (serverdə yoxlanılır) ---
    let discountQepik = 0;
    let appliedCode: string | null = null;

    if (data.discountCode) {
      const code = data.discountCode.toUpperCase();
      const now = new Date();
      const d = await prisma.discount.findFirst({
        where: {
          code,
          isActive: true,
          OR: [{ startsAt: null }, { startsAt: { lte: now } }],
          AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
        },
      });

      if (
        d &&
        subtotalQepik >= d.minSubtotal &&
        (d.maxUses === null || d.usedCount < d.maxUses)
      ) {
        discountQepik =
          d.type === "PERCENT"
            ? Math.floor((subtotalQepik * Math.min(d.value, 100)) / 100)
            : Math.min(d.value, subtotalQepik);
        appliedCode = d.code;
      }
    }

    const afterDiscount = Math.max(0, subtotalQepik - discountQepik);
    const deliveryFeeQepik =
      shopConfig.freeDeliveryOverQepik > 0 && afterDiscount >= shopConfig.freeDeliveryOverQepik
        ? 0
        : shopConfig.deliveryFeeQepik;

    const totalQepik = afterDiscount + deliveryFeeQepik;
    const phone = normalizePhone(data.phone);
    const orderNo = generateOrderNo();

    await prisma.$transaction(async (tx) => {
      // Ehtiyatı şərti azaltma — eyni anda iki sifariş gəlsə ikincisi boşa çıxır.
      for (const line of lines) {
        if (!line.trackStock) continue;
        const updated = await tx.product.updateMany({
          where: { id: line.productId, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity }, salesCount: { increment: line.quantity } },
        });
        if (updated.count === 0) {
          throw new OutOfStockError(line.modelName);
        }
      }

      const customer = await tx.customer.upsert({
        where: { phone },
        create: {
          fullName: data.fullName,
          phone,
          email: data.email ?? null,
          city: data.city,
          address: data.address,
        },
        update: {
          fullName: data.fullName,
          email: data.email ?? undefined,
          city: data.city,
          address: data.address,
        },
      });

      await tx.order.create({
        data: {
          orderNo,
          customerId: customer.id,
          fullName: data.fullName,
          phone,
          email: data.email ?? null,
          city: data.city,
          address: data.address,
          notes: data.notes ?? null,
          status: "PENDING",
          paymentMethod: data.paymentMethod,
          paymentStatus: "UNPAID",
          subtotalQepik,
          discountQepik,
          deliveryFeeQepik,
          totalQepik,
          discountCode: appliedCode,
          items: {
            create: lines.map((l) => ({
              productId: l.productId,
              brandName: l.brandName,
              modelName: l.modelName,
              slug: l.slug,
              imageUrl: l.imageUrl,
              priceQepik: l.priceQepik,
              quantity: l.quantity,
              lineQepik: l.lineQepik,
            })),
          },
        },
      });

      if (appliedCode) {
        await tx.discount.updateMany({
          where: { code: appliedCode },
          data: { usedCount: { increment: 1 } },
        });
      }
    });

    revalidatePath("/admin/orders");
    return { ok: true, data: { orderNo } };
  } catch (error) {
    if (error instanceof OutOfStockError) {
      return { ok: false, message: t.cart.stockAdjusted };
    }
    console.error("[order]", error);
    return { ok: false, message: t.errors.generalBody };
  }
}

class OutOfStockError extends Error {
  constructor(model: string) {
    super(`out-of-stock:${model}`);
    this.name = "OutOfStockError";
  }
}
