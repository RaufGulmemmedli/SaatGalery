import { z } from "zod";
import { t } from "@/lib/i18n";
import { isValidAzPhone } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                              köməkçi tiplər                                */
/* -------------------------------------------------------------------------- */

export type FieldErrors = Record<string, string>;

/** Zod xətalarını sahə → mesaj şəklinə çevirir (ilk xəta qalır) */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

const trimmed = (max: number) => z.string().trim().max(max, t.errors.tooLong(max));

const optionalText = (max: number) =>
  trimmed(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined));

const phoneSchema = z
  .string()
  .trim()
  .min(1, t.errors.required)
  .refine(isValidAzPhone, t.errors.invalidPhone);

const optionalEmail = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : undefined))
  .refine((v) => v === undefined || z.string().email().safeParse(v).success, t.errors.invalidEmail);

/** "12,50" / "12.50" → qəpik (Int) */
const aznToQepikSchema = z
  .union([z.string(), z.number()])
  .transform((v) =>
    Number(typeof v === "number" ? v : v.replace(/\s|₼/g, "").replace(",", ".")),
  )
  .refine((n) => Number.isFinite(n) && n >= 0, t.errors.required)
  .transform((n) => Math.round(n * 100));

const optionalAznToQepik = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return undefined;
    const s = typeof v === "number" ? String(v) : v.replace(/\s|₼/g, "").replace(",", ".");
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : undefined;
  });

const optionalInt = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? Math.trunc(n) : undefined;
  });

const optionalFloat = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return undefined;
    const n = Number(typeof v === "string" ? v.replace(",", ".") : v);
    return Number.isFinite(n) ? n : undefined;
  });

const checkbox = z
  .union([z.string(), z.boolean(), z.undefined()])
  .transform((v) => v === true || v === "on" || v === "true" || v === "1");

export const GENDERS = ["MALE", "FEMALE", "UNISEX"] as const;
export const MOVEMENTS = [
  "AUTOMATIC",
  "MANUAL",
  "QUARTZ",
  "SOLAR",
  "KINETIC",
  "SMART",
] as const;
export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export const PAYMENT_METHODS = ["CASH_ON_DELIVERY", "BANK_TRANSFER", "CARD_ONLINE"] as const;
export const ADMIN_ROLES = ["SUPERADMIN", "ADMIN", "EDITOR", "VIEWER"] as const;
export const DISCOUNT_TYPES = ["PERCENT", "FIXED"] as const;
export const BANNER_SLOTS = ["HERO", "HOME_MID", "SHOP_TOP"] as const;

/* -------------------------------------------------------------------------- */
/*                                storefront                                  */
/* -------------------------------------------------------------------------- */

export const cartLineSchema = z.object({
  slug: z.string().trim().min(1),
  quantity: z.coerce.number().int().min(1).max(10),
});

export const checkoutSchema = z.object({
  fullName: trimmed(120).min(3, t.errors.tooShort(3)),
  phone: phoneSchema,
  email: optionalEmail,
  city: trimmed(80).min(2, t.errors.required),
  address: trimmed(400).min(5, t.errors.tooShort(5)),
  notes: optionalText(1000),
  paymentMethod: z.enum(PAYMENT_METHODS),
  discountCode: optionalText(40),
  items: z.array(cartLineSchema).min(1, t.checkout.emptyCart).max(50),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().min(1, t.errors.required).email(t.errors.invalidEmail),
});

export const contactSchema = z.object({
  fullName: trimmed(120).min(3, t.errors.tooShort(3)),
  phone: optionalText(40),
  email: optionalEmail,
  subject: optionalText(160),
  body: trimmed(3000).min(10, t.errors.tooShort(10)),
});

export const reviewSchema = z.object({
  productSlug: optionalText(140),
  authorName: trimmed(80).min(2, t.errors.tooShort(2)),
  city: optionalText(80),
  rating: z.coerce.number().int().min(1).max(5),
  body: trimmed(2000).min(10, t.errors.tooShort(10)),
});

/* -------------------------------------------------------------------------- */
/*                                   admin                                    */
/* -------------------------------------------------------------------------- */

export const adminLoginSchema = z.object({
  email: z.string().trim().min(1, t.errors.required).email(t.errors.invalidEmail),
  password: z.string().min(1, t.errors.required),
});

export const productSchema = z.object({
  id: optionalText(40),
  model: trimmed(160).min(2, t.errors.tooShort(2)),
  slug: optionalText(160),
  reference: optionalText(80),
  brandId: z.string().trim().min(1, t.errors.required),
  categoryId: optionalText(40),
  priceQepik: aznToQepikSchema,
  oldPriceQepik: optionalAznToQepik,
  stock: z.coerce.number().int().min(0).default(0),
  trackStock: checkbox,
  gender: z.enum(GENDERS).default("UNISEX"),
  shortDesc: optionalText(300),
  description: optionalText(6000),
  movement: z
    .union([z.enum(MOVEMENTS), z.literal("")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  caseDiameterMm: optionalFloat,
  caseMaterial: optionalText(80),
  strapMaterial: optionalText(80),
  glassType: optionalText(80),
  waterResistance: optionalText(60),
  dialColor: optionalText(60),
  warrantyMonths: optionalInt,
  isNew: checkbox,
  isBestseller: checkbox,
  isActive: checkbox,
  isDemo: checkbox,
  metaTitle: optionalText(200),
  metaDescription: optionalText(400),
  images: z.array(z.string().trim().min(1)).max(12).default([]),
  collectionIds: z.array(z.string().trim().min(1)).max(20).default([]),
});

export type ProductInput = z.infer<typeof productSchema>;

export const brandSchema = z.object({
  id: optionalText(40),
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  slug: optionalText(140),
  country: optionalText(80),
  logoUrl: optionalText(500),
  description: optionalText(2000),
  sortOrder: z.coerce.number().int().default(0),
  isActive: checkbox,
});

export const categorySchema = z.object({
  id: optionalText(40),
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  slug: optionalText(140),
  description: optionalText(2000),
  imageUrl: optionalText(500),
  sortOrder: z.coerce.number().int().default(0),
  isActive: checkbox,
});

export const collectionSchema = z.object({
  id: optionalText(40),
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  slug: optionalText(140),
  tagline: optionalText(200),
  description: optionalText(2000),
  imageUrl: optionalText(500),
  sortOrder: z.coerce.number().int().default(0),
  isFeatured: checkbox,
  isActive: checkbox,
});

export const discountSchema = z.object({
  id: optionalText(40),
  code: trimmed(40)
    .min(3, t.errors.tooShort(3))
    .transform((v) => v.toUpperCase()),
  type: z.enum(DISCOUNT_TYPES),
  value: z.coerce.number().int().min(1),
  minSubtotalAzn: optionalAznToQepik,
  maxUses: optionalInt,
  startsAt: optionalText(40),
  endsAt: optionalText(40),
  isActive: checkbox,
});

export const bannerSchema = z.object({
  id: optionalText(40),
  slot: z.enum(BANNER_SLOTS),
  title: optionalText(200),
  subtitle: optionalText(300),
  imageUrl: optionalText(500),
  ctaLabel: optionalText(60),
  ctaHref: optionalText(300),
  sortOrder: z.coerce.number().int().default(0),
  isActive: checkbox,
});

export const sitePageSchema = z.object({
  slug: z.string().trim().min(1),
  title: trimmed(200).min(2, t.errors.tooShort(2)),
  body: z.string().trim().min(1, t.errors.required).max(40000),
  isDraft: checkbox,
});

export const adminUserSchema = z.object({
  id: optionalText(40),
  fullName: trimmed(120).min(2, t.errors.tooShort(2)),
  email: z.string().trim().min(1, t.errors.required).email(t.errors.invalidEmail),
  role: z.enum(ADMIN_ROLES),
  password: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .refine((v) => v === undefined || v.length >= 8, t.errors.tooShort(8)),
  isActive: checkbox,
});

export const orderStatusSchema = z.object({
  orderId: z.string().trim().min(1),
  status: z.enum(ORDER_STATUSES),
});

/* -------------------------------------------------------------------------- */
/*                         mağaza filtr parametrləri                          */
/* -------------------------------------------------------------------------- */

export const SORT_OPTIONS = ["newest", "price-asc", "price-desc", "popular"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const shopParamsSchema = z.object({
  q: z.string().trim().max(120).optional(),
  brand: z.string().trim().max(400).optional(),
  category: z.string().trim().max(400).optional(),
  gender: z.string().trim().max(60).optional(),
  material: z.string().trim().max(400).optional(),
  min: z.coerce.number().min(0).optional(),
  max: z.coerce.number().min(0).optional(),
  sort: z.enum(SORT_OPTIONS).optional(),
  page: z.coerce.number().int().min(1).max(500).optional(),
  stock: z.string().optional(),
});

export type ShopParams = z.infer<typeof shopParamsSchema>;
