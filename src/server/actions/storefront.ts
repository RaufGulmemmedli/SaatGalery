"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { contactSchema, fieldErrors, type FieldErrors } from "@/lib/validators";
import { getProductsBySlugs } from "@/lib/queries";
import { applyDiscount } from "@/lib/credit";
import { t } from "@/lib/i18n";
import type { FreshCartLine } from "@/store/cart";
import { getVisitorSeller } from "@/server/seller-attribution";
import { takeIpAttempt, TOO_MANY_MESSAGE } from "@/lib/login-guard";
import { CAPTCHA_FAILED_MESSAGE, CAPTCHA_FIELD, verifyCaptcha } from "@/lib/captcha";

export type ActionFailure = { ok: false; message: string; errors?: FieldErrors };
export type ActionResult<T = undefined> = { ok: true; data: T } | ActionFailure;

function fail(message: string, errors?: FieldErrors): ActionFailure {
  return { ok: false, message, errors };
}

/** Server action-a istənilən dəyər göndərilə bilər — yalnız mətn slug-ları saxlanılır. */
function cleanSlugs(slugs: unknown, max: number): string[] {
  if (!Array.isArray(slugs)) return [];
  return slugs
    .filter((s): s is string => typeof s === "string" && s.length > 0 && s.length <= 200)
    .slice(0, max);
}

/* -------------------------------------------------------------------------- */
/*                                   əlaqə                                    */
/* -------------------------------------------------------------------------- */

/**
 * Sui-istifadəyə qarşı saatlıq limitlər: IP üzrə (login-guard), eyni əlaqə və
 * bütün sayt. Ümumi hədd yalnız bazanın dolmasına qarşı ehtiyatdır.
 */
const MAX_MESSAGES_PER_CONTACT = 3;
const MAX_MESSAGES_PER_HOUR = 300;

/** Açıq forma — giriş tələb olunmur. */
export async function sendContactMessage(formData: FormData): Promise<ActionResult> {
  // Bot tələsi: insan bu xananı görmür və doldurmur.
  if (formData.get("hp_field")) return { ok: true, data: undefined };

  const parsed = contactSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    subject: formData.get("subject") ?? "",
    body: formData.get("body") ?? "",
  });

  if (!parsed.success) return fail(t.errors.generalBody, fieldErrors(parsed.error));

  const { phone, email } = parsed.data;
  if (!phone && !email) {
    return fail(t.errors.generalBody, { phone: "Telefon və ya e-poçt yazın ki, cavab verə bilək." });
  }

  try {
    if (!(await takeIpAttempt("contact"))) return fail(TOO_MANY_MESSAGE);
    if (!(await verifyCaptcha(formData.get(CAPTCHA_FIELD)))) return fail(CAPTCHA_FAILED_MESSAGE);

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const [sameContact, total] = await Promise.all([
      prisma.contactMessage.count({
        where: {
          createdAt: { gte: since },
          OR: [...(phone ? [{ phone }] : []), ...(email ? [{ email }] : [])],
        },
      }),
      prisma.contactMessage.count({ where: { createdAt: { gte: since } } }),
    ]);
    if (sameContact >= MAX_MESSAGES_PER_CONTACT || total >= MAX_MESSAGES_PER_HOUR) {
      return fail("Çox sayda müraciət göndərilib. Bir saatdan sonra yenidən yoxlayın.");
    }

    // Satıcı linki ilə gələnin mesajı həmin satıcıya da düşür
    const seller = await getVisitorSeller();
    await prisma.contactMessage.create({ data: { ...parsed.data, sellerId: seller?.id ?? null } });
    revalidatePath("/admin/messages");
    revalidatePath("/seller", "layout");
    return { ok: true, data: undefined };
  } catch (error) {
    console.error("[contact]", error);
    return fail(t.contact.error);
  }
}

/* -------------------------------------------------------------------------- */
/*                          səbətin serverdə yoxlanması                       */
/* -------------------------------------------------------------------------- */

/**
 * Səbətdəki məhsulların cari qiymət/ehtiyatını qaytarır (klient uyğunlaşdırır).
 * Siyahıda olmayan slug — satışdan çıxmış məhsuldur. Baza xətası isə ATILIR ki,
 * klient boş cavabı "hamısı silinib" kimi başa düşüb səbəti boşaltmasın.
 */
export async function fetchFreshCartLines(slugs: string[]): Promise<FreshCartLine[]> {
  const list = cleanSlugs(slugs, 50);
  if (!list.length) return [];

  const rows = await prisma.product.findMany({
    where: { slug: { in: list }, isActive: true },
    select: {
      slug: true,
      priceQepik: true,
      cashDiscountQepik: true,
      creditPriceQepik: true,
      creditDiscountQepik: true,
      stock: true,
      trackStock: true,
    },
  });

  return rows.map((p) => ({
    slug: p.slug,
    priceQepik: applyDiscount(p.priceQepik, p.cashDiscountQepik),
    creditPriceQepik: applyDiscount(p.creditPriceQepik, p.creditDiscountQepik),
    stock: p.stock,
    trackStock: p.trackStock,
  }));
}

/** Seçilmişlər / son baxılanlar üçün məhsul kartları */
export async function fetchProductsBySlugs(slugs: string[]) {
  return getProductsBySlugs(cleanSlugs(slugs, 60));
}
