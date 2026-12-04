/**
 * Sayt səviyyəli konfiqurasiya.
 * Hər şey mühit dəyişənlərindən oxunur — kodda sabit sirr yoxdur.
 */

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function bool(value: string | undefined, fallback = false): boolean {
  if (value === undefined || value === "") return fallback;
  return value === "true" || value === "1";
}

export const siteConfig = {
  name: "Saat Gallery",
  tagline: "Luxury Watch",
  description:
    "Saat Gallery — seçilmiş lüks saat kolleksiyaları. Orijinal modellər, rəsmi zəmanət və Azərbaycan üzrə çatdırılma.",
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
  /** Çatdırılma haqqı — qəpik */
  deliveryFeeQepik: num(process.env.NEXT_PUBLIC_DELIVERY_FEE_QEPIK, 1000),
  /** Bu məbləğdən yuxarı sifarişlərdə çatdırılma pulsuz (0 = heç vaxt) */
  freeDeliveryOverQepik: num(process.env.NEXT_PUBLIC_FREE_DELIVERY_OVER_QEPIK, 0),
  perPage: 12,
  maxQuantityPerLine: 10,
} as const;

/**
 * Ödəniş üsulları.
 * CARD_ONLINE yalnız real, avtorizasiya olunmuş provayder qoşulduqdan sonra
 * aktivləşdirilə bilər. Saxta "ödəniş uğurlu" axını YOXDUR.
 */
export const paymentConfig = {
  cashOnDelivery: bool(process.env.NEXT_PUBLIC_ENABLE_COD, true),
  bankTransfer: bool(process.env.NEXT_PUBLIC_ENABLE_BANK_TRANSFER, true),
  cardOnline: bool(process.env.NEXT_PUBLIC_ENABLE_CARD, false),
} as const;

/**
 * Kinematik showcase üçün opsional 3D model.
 * Boşdursa marka işarəsi kodla qurulan real 3D həndəsə ilə göstərilir.
 * Lisenziyalı .glb verildikdə avtomatik ona keçir.
 */
export const showcaseConfig = {
  modelUrl: process.env.NEXT_PUBLIC_WATCH_MODEL_URL || "",
} as const;

