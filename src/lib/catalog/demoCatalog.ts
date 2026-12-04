import type {
  FilterOptions,
  ProductCard,
  ProductDetail,
  ProductListResult,
} from "@/lib/queries";
import type { ShopParams } from "@/lib/validators";
import { shopConfig } from "@/lib/config";
import { slugify } from "@/lib/utils";

/**
 * NÜMUNƏ (DEMO) KATALOQ — baza qoşulmayanda və ya baza boş olanda işləyir.
 *
 * Brend və model adları UYDURMADIR — real saat evlərinə aid deyil.
 * Qiymət, ehtiyat və texniki xüsusiyyətlər real deyil.
 * Hər məhsul `isDemo: true` daşıyır və saytda "DEMO" nişanı ilə göstərilir.
 *
 * Real inventar bazaya yüklənən kimi (admin → CSV idxalı və ya əl ilə)
 * bütün sorğular avtomatik baza datasına keçir — bu fayla toxunmaq lazım deyil.
 */

type Seed = {
  brand: string;
  model: string;
  category: string;
  collections: string[];
  priceAzn: number;
  oldPriceAzn?: number;
  stock: number;
  gender: "MALE" | "FEMALE" | "UNISEX";
  movement: "AUTOMATIC" | "MANUAL" | "QUARTZ" | "SOLAR" | "KINETIC" | "SMART";
  caseDiameterMm: number;
  caseMaterial: string;
  strapMaterial: string;
  glassType: string;
  waterResistance: string;
  dialColor: string;
  warrantyMonths: number;
  isNew?: boolean;
  isBestseller?: boolean;
  salesCount?: number;
  shortDesc: string;
};

const BRAND_META: Record<string, { country: string; description: string }> = {
  "Aurum Genève": {
    country: "İsveçrə",
    description: "Nümunə brend — klassik zərif modellər, nazik korpus, sadə siferblat.",
  },
  "Meridian Co.": {
    country: "Almaniya",
    description: "Nümunə brend — texniki və idman saatları, yüksək suya davamlılıq.",
  },
  Caldera: {
    country: "İtaliya",
    description: "Nümunə brend — cəsur dizayn, rəngli siferblatlar, güclü xarakter.",
  },
  "Nordé": {
    country: "Danimarka",
    description: "Nümunə brend — minimalist skandinav üslubu, təmiz xətlər.",
  },
  Strata: {
    country: "Yaponiya",
    description: "Nümunə brend — dəqiq kvars, solar və kinetik mexanizmlər.",
  },
};

const CATEGORY_META: Record<string, string> = {
  Klassik: "Gündəlik və rəsmi geyimlə uyğun sadə modellər.",
  Dalğıc: "Yüksək suya davamlılıq, fırlanan bezel.",
  Xronoqraf: "Saniyəölçən funksiyası olan modellər.",
  İdman: "Yüngül, davamlı, aktiv istifadə üçün.",
  Smart: "Ağıllı funksiyalar və bildirişlər.",
};

const COLLECTION_META: Record<string, string> = {
  Heritage: "Klassik formanın davamı",
  "Deep Blue": "Su altı üçün hazırlanmış",
  "Gold Edition": "Şampan qızılı detallar",
  Everyday: "Gündəlik rahatlıq",
};

const SEEDS: Seed[] = [
  {
    brand: "Aurum Genève", model: "Classique 39", category: "Klassik", collections: ["Heritage"],
    priceAzn: 2480, stock: 4, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 39,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Sapfir",
    waterResistance: "50 m / 5 ATM", dialColor: "Ağ", warrantyMonths: 24,
    isBestseller: true, salesCount: 48,
    shortDesc: "Nazik korpus, tətbiq olunmuş indekslər, gündəlik və rəsmi istifadə üçün.",
  },
  {
    brand: "Aurum Genève", model: "Classique Or 36", category: "Klassik",
    collections: ["Heritage", "Gold Edition"],
    priceAzn: 4190, oldPriceAzn: 4690, stock: 2, gender: "UNISEX", movement: "AUTOMATIC",
    caseDiameterMm: 36, caseMaterial: "Qızıl örtük", strapMaterial: "Dəri", glassType: "Sapfir",
    waterResistance: "30 m / 3 ATM", dialColor: "Şampan", warrantyMonths: 24, salesCount: 11,
    shortDesc: "Şampan siferblat və qızıl örtüklü korpus — zərif axşam modeli.",
  },
  {
    brand: "Aurum Genève", model: "Lune 34", category: "Klassik", collections: ["Heritage"],
    priceAzn: 2890, stock: 3, gender: "FEMALE", movement: "QUARTZ", caseDiameterMm: 34,
    caseMaterial: "Polad", strapMaterial: "Polad braslet", glassType: "Sapfir",
    waterResistance: "30 m / 3 ATM", dialColor: "Gümüşü", warrantyMonths: 24, isNew: true,
    shortDesc: "Kiçik korpus, incə braslet, yüngül gündəlik model.",
  },
  {
    brand: "Aurum Genève", model: "Manuel 1952", category: "Klassik", collections: ["Heritage"],
    priceAzn: 5680, stock: 1, gender: "MALE", movement: "MANUAL", caseDiameterMm: 37,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Sapfir",
    waterResistance: "30 m / 3 ATM", dialColor: "Qəhvəyi", warrantyMonths: 36, salesCount: 6,
    shortDesc: "Əl ilə qurulan mexanizm, nazik korpus, vintage ilham.",
  },
  {
    brand: "Meridian Co.", model: "Profondo 300", category: "Dalğıc", collections: ["Deep Blue"],
    priceAzn: 3650, stock: 6, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 42,
    caseMaterial: "Polad", strapMaterial: "Kauçuk", glassType: "Sapfir",
    waterResistance: "300 m / 30 ATM", dialColor: "Mavi", warrantyMonths: 36,
    isBestseller: true, salesCount: 62,
    shortDesc: "Bir istiqamətli fırlanan bezel, lüminessent indekslər, vintli taç.",
  },
  {
    brand: "Meridian Co.", model: "Profondo GMT", category: "Dalğıc", collections: ["Deep Blue"],
    priceAzn: 4320, stock: 3, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 42,
    caseMaterial: "Polad", strapMaterial: "Polad braslet", glassType: "Sapfir",
    waterResistance: "200 m / 20 ATM", dialColor: "Qara", warrantyMonths: 36, isNew: true,
    salesCount: 18,
    shortDesc: "İkinci saat qurşağı göstəricisi ilə səyahət modeli.",
  },
  {
    brand: "Meridian Co.", model: "Tachy Chrono", category: "Xronoqraf", collections: ["Everyday"],
    priceAzn: 3180, oldPriceAzn: 3580, stock: 5, gender: "MALE", movement: "QUARTZ",
    caseDiameterMm: 41, caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Mineral",
    waterResistance: "100 m / 10 ATM", dialColor: "Antrasit", warrantyMonths: 24, salesCount: 27,
    shortDesc: "Üç sayğaclı xronoqraf, taximetr şkalası.",
  },
  {
    brand: "Meridian Co.", model: "Terra Titan", category: "İdman", collections: ["Everyday"],
    priceAzn: 3090, stock: 6, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 41,
    caseMaterial: "Titan", strapMaterial: "Kauçuk", glassType: "Sapfir",
    waterResistance: "100 m / 10 ATM", dialColor: "Antrasit", warrantyMonths: 36, salesCount: 14,
    shortDesc: "Yüngül titan korpus, uzunmüddətli rahat istifadə.",
  },
  {
    brand: "Caldera", model: "Rosso 40", category: "Xronoqraf", collections: ["Everyday"],
    priceAzn: 2150, stock: 7, gender: "UNISEX", movement: "QUARTZ", caseDiameterMm: 40,
    caseMaterial: "Polad", strapMaterial: "Kauçuk", glassType: "Mineral",
    waterResistance: "100 m / 10 ATM", dialColor: "Bordo", warrantyMonths: 24, isNew: true,
    salesCount: 21,
    shortDesc: "Bordo siferblat, kontrast əqrəblər — fərqlənən gündəlik model.",
  },
  {
    brand: "Caldera", model: "Verde Automatico", category: "Klassik", collections: ["Heritage"],
    priceAzn: 3940, stock: 2, gender: "MALE", movement: "AUTOMATIC", caseDiameterMm: 40,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Sapfir",
    waterResistance: "50 m / 5 ATM", dialColor: "Yaşıl", warrantyMonths: 24,
    isBestseller: true, salesCount: 39,
    shortDesc: "Günəş şüalı yaşıl siferblat, açıq arxa qapaq.",
  },
  {
    brand: "Caldera", model: "Notte PVD", category: "İdman", collections: ["Everyday"],
    priceAzn: 2760, stock: 0, gender: "MALE", movement: "QUARTZ", caseDiameterMm: 44,
    caseMaterial: "Qara PVD polad", strapMaterial: "Kauçuk", glassType: "Mineral",
    waterResistance: "100 m / 10 ATM", dialColor: "Qara", warrantyMonths: 24, salesCount: 9,
    shortDesc: "Tam qara görünüş, iri korpus, yüksək oxunaqlılıq.",
  },
  {
    brand: "Caldera", model: "Azzurro 36", category: "Klassik",
    collections: ["Deep Blue", "Everyday"],
    priceAzn: 1680, stock: 8, gender: "FEMALE", movement: "QUARTZ", caseDiameterMm: 36,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Mineral",
    waterResistance: "50 m / 5 ATM", dialColor: "Mavi", warrantyMonths: 24, salesCount: 16,
    shortDesc: "Dərin mavi siferblat, kiçik korpus, gündəlik model.",
  },
  {
    brand: "Nordé", model: "Linje 38", category: "Klassik", collections: ["Everyday"],
    priceAzn: 1290, stock: 12, gender: "UNISEX", movement: "QUARTZ", caseDiameterMm: 38,
    caseMaterial: "Polad", strapMaterial: "Dəri", glassType: "Mineral",
    waterResistance: "30 m / 3 ATM", dialColor: "Ağ", warrantyMonths: 24,
    isBestseller: true, salesCount: 71,
    shortDesc: "İndekssiz minimalist siferblat, nazik korpus.",
  },
  {
    brand: "Nordé", model: "Linje Mesh", category: "Klassik", collections: ["Everyday"],
    priceAzn: 1490, stock: 9, gender: "FEMALE", movement: "QUARTZ", caseDiameterMm: 32,
    caseMaterial: "Polad", strapMaterial: "Mesh braslet", glassType: "Mineral",
    waterResistance: "30 m / 3 ATM", dialColor: "Gümüşü", warrantyMonths: 24, salesCount: 23,
    shortDesc: "Mesh braslet, incə korpus, yüngül gündəlik seçim.",
  },
  {
    brand: "Nordé", model: "Skygge Gold", category: "Klassik", collections: ["Gold Edition"],
    priceAzn: 1890, oldPriceAzn: 2190, stock: 4, gender: "FEMALE", movement: "QUARTZ",
    caseDiameterMm: 34, caseMaterial: "Qızıl örtük", strapMaterial: "Mesh braslet",
    glassType: "Mineral", waterResistance: "30 m / 3 ATM", dialColor: "Şampan",
    warrantyMonths: 24, isNew: true, salesCount: 12,
    shortDesc: "Şampan ton, qızıl örtüklü mesh braslet.",
  },
  {
    brand: "Strata", model: "Solar Field", category: "İdman", collections: ["Everyday"],
    priceAzn: 1760, stock: 10, gender: "UNISEX", movement: "SOLAR", caseDiameterMm: 40,
    caseMaterial: "Titan", strapMaterial: "Tekstil", glassType: "Sapfir",
    waterResistance: "100 m / 10 ATM", dialColor: "Qara", warrantyMonths: 24, isNew: true,
    salesCount: 31,
    shortDesc: "Günəş enerjisi ilə işləyir — batareya dəyişdirmək lazım deyil.",
  },
  {
    brand: "Strata", model: "Kinetic Diver", category: "Dalğıc", collections: ["Deep Blue"],
    priceAzn: 2340, stock: 5, gender: "MALE", movement: "KINETIC", caseDiameterMm: 43,
    caseMaterial: "Polad", strapMaterial: "Polad braslet", glassType: "Mineral",
    waterResistance: "200 m / 20 ATM", dialColor: "Mavi", warrantyMonths: 24, salesCount: 19,
    shortDesc: "Hərəkət enerjisi ilə dolan mexanizm, dalğıc bezel.",
  },
  {
    brand: "Strata", model: "Pulse Smart", category: "Smart", collections: ["Everyday"],
    priceAzn: 980, stock: 15, gender: "UNISEX", movement: "SMART", caseDiameterMm: 44,
    caseMaterial: "Alüminium", strapMaterial: "Silikon", glassType: "Mineral",
    waterResistance: "50 m / 5 ATM", dialColor: "Qara", warrantyMonths: 12, isNew: true,
    salesCount: 44,
    shortDesc: "Bildiriş, addım və nəbz izləmə — gündəlik aktiv istifadə üçün.",
  },
];

const DEMO_NOTE =
  "Bu NÜMUNƏ (demo) məhsuldur — qiymət, ehtiyat və texniki xüsusiyyətlər real deyil. " +
  "Real inventar yükləndikdən sonra bu yazı itir.";

export type DemoProduct = ProductDetail & {
  categoryKey: string;
  collectionKeys: string[];
  salesCount: number;
  createdOrder: number;
};

export const DEMO_PRODUCTS: DemoProduct[] = SEEDS.map((s, index) => {
  const slug = slugify(`${s.brand}-${s.model}`);
  return {
    id: `demo-${slug}`,
    slug,
    model: s.model,
    brandName: s.brand,
    brandSlug: slugify(s.brand),
    priceQepik: Math.round(s.priceAzn * 100),
    oldPriceQepik: s.oldPriceAzn ? Math.round(s.oldPriceAzn * 100) : null,
    image: null,
    imageAlt: null,
    hoverImage: null,
    stock: s.stock,
    trackStock: true,
    isNew: s.isNew ?? false,
    isBestseller: s.isBestseller ?? false,
    isDemo: true,
    dialColor: s.dialColor,
    caseMaterial: s.caseMaterial,
    reference: null,
    description: `${s.shortDesc}\n\n${DEMO_NOTE}`,
    shortDesc: s.shortDesc,
    categoryName: s.category,
    categorySlug: slugify(s.category),
    gender: s.gender,
    movement: s.movement,
    caseDiameterMm: s.caseDiameterMm,
    strapMaterial: s.strapMaterial,
    glassType: s.glassType,
    waterResistance: s.waterResistance,
    warrantyMonths: s.warrantyMonths,
    metaTitle: null,
    metaDescription: null,
    images: [],
    collections: s.collections.map((name) => ({ slug: slugify(name), name })),
    categoryKey: s.category,
    collectionKeys: s.collections,
    salesCount: s.salesCount ?? 0,
    createdOrder: SEEDS.length - index,
  };
});

function toCard(p: DemoProduct): ProductCard {
  return {
    id: p.id,
    slug: p.slug,
    model: p.model,
    brandName: p.brandName,
    brandSlug: p.brandSlug,
    priceQepik: p.priceQepik,
    oldPriceQepik: p.oldPriceQepik,
    image: p.image,
    imageAlt: p.imageAlt,
    hoverImage: p.hoverImage,
    stock: p.stock,
    trackStock: p.trackStock,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isDemo: p.isDemo,
    dialColor: p.dialColor,
    caseMaterial: p.caseMaterial,
  };
}

/* ------------------------------------------------------------- siyahılar */

export function demoBrands() {
  const names = Array.from(new Set(DEMO_PRODUCTS.map((p) => p.brandName)));
  return names.map((name, i) => ({
    id: `demo-brand-${i}`,
    slug: slugify(name),
    name,
    country: BRAND_META[name]?.country ?? null,
    logoUrl: null,
    description: BRAND_META[name]?.description ?? null,
    isDemo: true,
    _count: { products: DEMO_PRODUCTS.filter((p) => p.brandName === name).length },
  }));
}

export function demoCollections() {
  const names = Object.keys(COLLECTION_META);
  return names.map((name, i) => ({
    id: `demo-collection-${i}`,
    slug: slugify(name),
    name,
    tagline: COLLECTION_META[name],
    description: null as string | null,
    imageUrl: null as string | null,
    isDemo: true,
    isFeatured: true,
    _count: { products: DEMO_PRODUCTS.filter((p) => p.collectionKeys.includes(name)).length },
  }));
}

export function demoCategories() {
  const names = Object.keys(CATEGORY_META);
  return names.map((name, i) => ({
    id: `demo-category-${i}`,
    slug: slugify(name),
    name,
    description: CATEGORY_META[name],
    imageUrl: null as string | null,
  }));
}

export function demoBrandBySlug(slug: string) {
  return demoBrands().find((b) => b.slug === slug) ?? null;
}

export function demoCollectionBySlug(slug: string) {
  return demoCollections().find((c) => c.slug === slug) ?? null;
}

export function demoCategoryBySlug(slug: string) {
  return demoCategories().find((c) => c.slug === slug) ?? null;
}

export function demoProductBySlug(slug: string): ProductDetail | null {
  return DEMO_PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export function demoProductsBySlugs(slugs: string[]): ProductCard[] {
  const order = new Map(slugs.map((s, i) => [s, i]));
  return DEMO_PRODUCTS.filter((p) => order.has(p.slug))
    .sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0))
    .map(toCard);
}

export function demoRelated(product: ProductDetail, limit = 4): ProductCard[] {
  return DEMO_PRODUCTS.filter(
    (p) =>
      p.id !== product.id &&
      (p.categorySlug === product.categorySlug || p.brandSlug === product.brandSlug),
  )
    .sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller))
    .slice(0, limit)
    .map(toCard);
}

export function demoBestsellers(limit = 8): ProductCard[] {
  return DEMO_PRODUCTS.filter((p) => p.isBestseller)
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, limit)
    .map(toCard);
}

export function demoNewArrivals(limit = 8): ProductCard[] {
  return [...DEMO_PRODUCTS]
    .sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.createdOrder - a.createdOrder)
    .slice(0, limit)
    .map(toCard);
}

export function demoShowcase(limit = 3): ProductCard[] {
  return [...DEMO_PRODUCTS]
    .sort((a, b) => b.priceQepik - a.priceQepik)
    .slice(0, limit)
    .map(toCard);
}

/* ------------------------------------------------------------- filtrləmə */

export type CatalogScope = {
  brandSlug?: string;
  collectionSlug?: string;
  categorySlug?: string;
};

function csv(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}

export function demoGetProducts(params: ShopParams, scope?: CatalogScope): ProductListResult {
  let items = [...DEMO_PRODUCTS];

  if (scope?.brandSlug) items = items.filter((p) => p.brandSlug === scope.brandSlug);
  if (scope?.categorySlug) items = items.filter((p) => p.categorySlug === scope.categorySlug);
  if (scope?.collectionSlug) {
    items = items.filter((p) => p.collections.some((c) => c.slug === scope.collectionSlug));
  }

  if (params.q) {
    const q = params.q.toLocaleLowerCase("az");
    items = items.filter((p) =>
      [p.model, p.brandName, p.shortDesc ?? ""].some((v) =>
        v.toLocaleLowerCase("az").includes(q),
      ),
    );
  }

  const brands = csv(params.brand);
  if (brands.length) items = items.filter((p) => brands.includes(p.brandSlug));

  const categories = csv(params.category);
  if (categories.length) {
    items = items.filter((p) => p.categorySlug && categories.includes(p.categorySlug));
  }

  const genders = csv(params.gender);
  if (genders.length) items = items.filter((p) => genders.includes(p.gender));

  const materials = csv(params.material);
  if (materials.length) {
    items = items.filter((p) => p.caseMaterial && materials.includes(p.caseMaterial));
  }

  if (params.min !== undefined) {
    const min = Math.round(params.min * 100);
    items = items.filter((p) => p.priceQepik >= min);
  }
  if (params.max !== undefined) {
    const max = Math.round(params.max * 100);
    items = items.filter((p) => p.priceQepik <= max);
  }

  if (params.stock === "1") items = items.filter((p) => !p.trackStock || p.stock > 0);

  switch (params.sort) {
    case "price-asc":
      items.sort((a, b) => a.priceQepik - b.priceQepik);
      break;
    case "price-desc":
      items.sort((a, b) => b.priceQepik - a.priceQepik);
      break;
    case "popular":
      items.sort((a, b) => b.salesCount - a.salesCount || b.createdOrder - a.createdOrder);
      break;
    default:
      items.sort((a, b) => b.createdOrder - a.createdOrder);
  }

  const page = params.page ?? 1;
  const perPage = shopConfig.perPage;
  const total = items.length;

  return {
    items: items.slice((page - 1) * perPage, page * perPage).map(toCard),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export function demoFilterOptions(): FilterOptions {
  const prices = DEMO_PRODUCTS.map((p) => p.priceQepik);
  return {
    brands: demoBrands().map((b) => ({ slug: b.slug, name: b.name, count: b._count.products })),
    categories: demoCategories().map((c) => ({
      slug: c.slug,
      name: c.name,
      count: DEMO_PRODUCTS.filter((p) => p.categorySlug === c.slug).length,
    })),
    materials: Array.from(
      new Set(DEMO_PRODUCTS.map((p) => p.caseMaterial).filter((m): m is string => Boolean(m))),
    ).sort((a, b) => a.localeCompare(b, "az")),
    priceMinAzn: Math.floor(Math.min(...prices) / 100),
    priceMaxAzn: Math.ceil(Math.max(...prices) / 100),
  };
}

export function demoPublicSlugs() {
  return {
    products: DEMO_PRODUCTS.map((p) => ({ slug: p.slug, updatedAt: new Date() })),
    collections: demoCollections().map((c) => ({ slug: c.slug })),
    brands: demoBrands().map((b) => ({ slug: b.slug })),
  };
}
