/**
 * Sayt səviyyəli konfiqurasiya.
 * Hər şey mühit dəyişənlərindən oxunur — kodda sabit sirr yoxdur.
 */

export const siteConfig = {
  name: "Saat Gallery",
  tagline: "Luxury Watch",
  description:
    "Saat Gallery — seçilmiş lüks saat kolleksiyaları. Saat seçin, onlayn kredit sorğusu göndərin.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  locale: "az" as const,
  currency: "AZN" as const,
  contact: {
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
    address: process.env.NEXT_PUBLIC_CONTACT_ADDRESS || "",
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "",
  },
} as const;

/**
 * Brend asset-ləri. NEXT_PUBLIC_LOGO_URL boşdursa vektor işarə istifadə olunur.
 * Öz loqonuzu `public/brand/logo.svg` kimi qoyub bu dəyişəni "/brand/logo.svg" edin.
 */
export const brandConfig = {
  logoUrl: process.env.NEXT_PUBLIC_LOGO_URL || "",
  ogImageUrl: process.env.NEXT_PUBLIC_OG_IMAGE_URL || "",
} as const;

/**
 * Ana səhifə hero şəkli.
 * Boş qalsa işıqlı studiya kətanı + vektor saat təqdimatı göstərilir
 * (fotoşəkil kimi təqdim edilmir). Admin → Banner → HERO da bunu əvəz edir.
 */
export const heroConfig = {
  imageUrl: process.env.NEXT_PUBLIC_HERO_IMAGE_URL || "",
} as const;

export const shopConfig = {
  perPage: 12,
  maxQuantityPerLine: 10,
} as const;
