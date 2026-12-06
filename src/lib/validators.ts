import { z } from "zod";
import { t } from "@/lib/i18n";
import { isValidAzPhone, normalizePhone } from "@/lib/utils";
import { CONTACT_RELATIONS, CREDIT_TERMS, REQUEST_STATUSES } from "@/lib/credit";
import { SELLER_CODE_PATTERN } from "@/lib/seller-code";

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

/** RFC 5321 həddi; həddsiz mətn bazanı doldurub siyahı səhifələrini çökdürərdi */
const MAX_EMAIL = 254;
/** Yoxlanılan şifrənin həddi (bcrypt onsuz da yalnız ilk 72 baytı oxuyur) */
const MAX_PASSWORD_INPUT = 200;

const optionalEmail = z
  .string()
  .trim()
  .max(MAX_EMAIL, t.errors.tooLong(MAX_EMAIL))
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
export const ADMIN_ROLES = ["SUPERADMIN", "ADMIN", "EDITOR", "VIEWER"] as const;
export const BANNER_SLOTS = ["HERO", "HOME_MID", "SHOP_TOP"] as const;

/* -------------------------------------------------------------------------- */
/*                                storefront                                  */
/* -------------------------------------------------------------------------- */

export const cartLineSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  quantity: z.coerce.number().int().min(1).max(10),
});

export const contactSchema = z.object({
  fullName: trimmed(120).min(3, t.errors.tooShort(3)),
  phone: z
    .string()
    .trim()
    .max(40, t.errors.tooLong(40))
    .regex(/^(\+?[\d\s().-]{7,})?$/, t.errors.invalidPhone)
    .transform((v) => (v ? v : undefined)),
  email: optionalEmail,
  subject: optionalText(160),
  body: trimmed(3000).min(10, t.errors.tooShort(10)),
});

/* -------------------------------------------------------------------------- */
/*                        müştəri hesabı və kredit sorğusu                    */
/* -------------------------------------------------------------------------- */

/** +994XXXXXXXXX formasına gətirir */
export const phoneNumberSchema = phoneSchema.transform(normalizePhone);

/** Ən çox yoxlanılan şifrələr — toplu təxmin hücumunda ilk sınananlar */
const COMMON_PASSWORDS = new Set([
  "12345678", "123456789", "1234567890", "87654321", "123123123", "11223344",
  "password", "password1", "passw0rd", "qwerty123", "qwertyui", "qwerty12",
  "1q2w3e4r", "1qaz2wsx", "abc12345", "admin123", "azerbaycan", "saatgallery",
]);
export const WEAK_PASSWORD_MESSAGE = "Bu şifrə çox asandır. Başqa şifrə seçin.";

export function isWeakPassword(password: string): boolean {
  return COMMON_PASSWORDS.has(password.toLowerCase()) || /^(.)\1+$/.test(password);
}

const newPassword = z
  .string()
  .min(8, t.errors.tooShort(8))
  .max(72, t.errors.tooLong(72))
  .refine((p) => !isWeakPassword(p), WEAK_PASSWORD_MESSAGE);

export const customerRegisterSchema = z
  .object({
    fullName: trimmed(120).min(3, t.errors.tooShort(3)),
    phone: phoneNumberSchema,
    password: newPassword,
  })
  // Öz nömrəsi şifrə ola bilməz
  .refine((d) => !d.password.replace(/\D/g, "").includes(d.phone.slice(-9)), {
    path: ["password"],
    message: WEAK_PASSWORD_MESSAGE,
  });

export const customerLoginSchema = z.object({
  phone: phoneNumberSchema,
  password: z.string().min(1, t.errors.required).max(MAX_PASSWORD_INPUT),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, t.errors.required).max(MAX_PASSWORD_INPUT),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Şifrələr eyni deyil.",
  });

/** Emaillə bərpada cari şifrə yoxdur: link özü sübutdur */
export const passwordResetSchema = z
  .object({ newPassword, confirmPassword: z.string() })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Şifrələr eyni deyil.",
  });

export const creditContactSchema = z.object({
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  phone: phoneNumberSchema,
  relation: z.enum(CONTACT_RELATIONS, { message: "Bu şəxsin sizə kim olduğunu seçin." }),
});

/** Nağd alış: yalnız ad, soyad, nömrə, ünvan (üstəgəl razılıq və səbət). */
export const cashOrderSchema = z.object({
  firstName: trimmed(60).min(2, t.errors.tooShort(2)),
  lastName: trimmed(60).min(2, t.errors.tooShort(2)),
  phone: phoneNumberSchema,
  address: trimmed(400).min(5, t.errors.tooShort(5)),
  consent: z.literal(true, { message: "Davam etmək üçün razılıq verin." }),
  items: z
    .array(cartLineSchema)
    .min(1, "Səbət boşdur.")
    .max(20, "Bir sorğuda ən çox 20 model ola bilər."),
});

export type CashOrderInput = z.infer<typeof cashOrderSchema>;

/** Vəsiqə şəkilləri FormData-da ayrıca fayl kimi gəlir (idFront, idBack). */
export const creditRequestSchema = cashOrderSchema
  .extend({
    contacts: z.array(creditContactSchema).length(2, "İki əlavə nömrə mütləqdir."),
    hasActiveDelay: z.enum(["yes", "no"], { message: "Bəli və ya Xeyr seçin." }),
    termMonths: z.coerce
      .number()
      .refine((n) => (CREDIT_TERMS as readonly number[]).includes(n), "Kredit müddətini seçin."),
  })
  .superRefine((d, ctx) => {
    const seen = new Set([d.phone]);
    d.contacts.forEach((c, i) => {
      if (seen.has(c.phone)) {
        ctx.addIssue({
          code: "custom",
          path: ["contacts", i, "phone"],
          message: "Nömrələr bir-birindən fərqli olmalıdır.",
        });
      }
      seen.add(c.phone);
    });
  });

export type CreditRequestInput = z.infer<typeof creditRequestSchema>;

export const requestStatusSchema = z.object({
  requestId: z.string().trim().min(1).max(40),
  status: z.enum(REQUEST_STATUSES),
  reason: optionalText(500),
});

export const requestNoteSchema = z.object({
  requestId: z.string().trim().min(1).max(40),
  note: trimmed(2000).min(2, t.errors.tooShort(2)),
  nextCallAt: optionalText(40),
});

/* -------------------------------------------------------------------------- */
/*                                  satıcı                                    */
/* -------------------------------------------------------------------------- */

const emailLower = z
  .string()
  .trim()
  .min(1, t.errors.required)
  .max(MAX_EMAIL, t.errors.tooLong(MAX_EMAIL))
  .email(t.errors.invalidEmail)
  .transform((e) => e.toLowerCase());

export const sellerCodeSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SELLER_CODE_PATTERN, "Link kodu 3-30 simvol: latın hərfi, rəqəm və tire.");

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .transform((p) => (p ? p : undefined))
  .refine((p) => p === undefined || isValidAzPhone(p), t.errors.invalidPhone)
  .transform((p) => (p ? normalizePhone(p) : undefined));

export const sellerSchema = z.object({
  id: optionalText(40),
  fullName: trimmed(120).min(2, t.errors.tooShort(2)),
  email: emailLower,
  phone: optionalPhone,
  code: sellerCodeSchema,
  /** Yeni satıcı üçün mütləq; redaktədə boşdursa şifrə dəyişmir */
  password: z
    .string()
    .optional()
    .transform((p) => (p ? p : undefined))
    .refine((p) => p === undefined || (p.length >= 8 && p.length <= 72), t.errors.tooShort(8))
    .refine((p) => p === undefined || !isWeakPassword(p), WEAK_PASSWORD_MESSAGE),
  isActive: checkbox,
});

export const sellerProfileSchema = z.object({
  fullName: trimmed(120).min(2, t.errors.tooShort(2)),
  email: emailLower,
  phone: optionalPhone,
});

/* -------------------------------------------------------------------------- */
/*                                   admin                                    */
/* -------------------------------------------------------------------------- */

export const adminLoginSchema = z.object({
  email: z.string().trim().min(1, t.errors.required).max(MAX_EMAIL).email(t.errors.invalidEmail),
  password: z.string().min(1, t.errors.required).max(MAX_PASSWORD_INPUT),
});

export const productSchema = z.object({
  id: optionalText(40),
  model: trimmed(160).min(2, t.errors.tooShort(2)),
  slug: optionalText(160),
  reference: optionalText(80),
  brandId: z.string().trim().min(1, t.errors.required),
  categoryId: optionalText(40),
  priceQepik: aznToQepikSchema.refine((n) => n > 0, "Nağd qiyməti yazın."),
  creditPriceQepik: aznToQepikSchema.refine((n) => n > 0, "Kredit qiymətini yazın."),
  cashDiscountQepik: optionalAznToQepik.transform((n) => n ?? 0),
  creditDiscountQepik: optionalAznToQepik.transform((n) => n ?? 0),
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
  metaTitle: optionalText(200),
  metaDescription: optionalText(400),
  images: z.array(z.string().trim().min(1)).max(12).default([]),
  collectionIds: z.array(z.string().trim().min(1)).max(20).default([]),
})
  .refine((d) => d.cashDiscountQepik < d.priceQepik, {
    path: ["cashDiscountQepik"],
    message: "Endirim nağd qiymətdən az olmalıdır.",
  })
  .refine((d) => d.creditDiscountQepik < d.creditPriceQepik, {
    path: ["creditDiscountQepik"],
    message: "Endirim kredit qiymətindən az olmalıdır.",
  });

export type ProductInput = z.infer<typeof productSchema>;

const SORT_ORDER_MESSAGE = "Sıra -100000 ilə 100000 arasında tam ədəd olmalıdır.";

const sortOrder = z.coerce
  .number({ message: SORT_ORDER_MESSAGE })
  .int(SORT_ORDER_MESSAGE)
  .min(-100_000, SORT_ORDER_MESSAGE)
  .max(100_000, SORT_ORDER_MESSAGE)
  .default(0);

export const brandSchema = z.object({
  id: optionalText(40),
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  slug: optionalText(140),
  country: optionalText(80),
  logoUrl: optionalText(500),
  description: optionalText(2000),
  sortOrder,
  isActive: checkbox,
});

export const categorySchema = z.object({
  id: optionalText(40),
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  slug: optionalText(140),
  description: optionalText(2000),
  imageUrl: optionalText(500),
  sortOrder,
  isActive: checkbox,
});

export const collectionSchema = z.object({
  id: optionalText(40),
  name: trimmed(120).min(2, t.errors.tooShort(2)),
  slug: optionalText(140),
  tagline: optionalText(200),
  description: optionalText(2000),
  imageUrl: optionalText(500),
  sortOrder,
  isFeatured: checkbox,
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
  sortOrder,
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
  email: z.string().trim().min(1, t.errors.required).max(MAX_EMAIL).email(t.errors.invalidEmail),
  role: z.enum(ADMIN_ROLES),
  password: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined))
    .refine((v) => v === undefined || v.length >= 8, t.errors.tooShort(8))
    .refine((v) => v === undefined || v.length <= 72, t.errors.tooLong(72))
    .refine((v) => v === undefined || !isWeakPassword(v), WEAK_PASSWORD_MESSAGE),
  isActive: checkbox,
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
