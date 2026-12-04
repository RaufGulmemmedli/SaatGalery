import { cache } from "react";
import type { Gender, Movement, Prisma } from "@prisma/client";
import { prisma, safeRead, hasDatabaseUrl } from "@/lib/prisma";
import { shopConfig } from "@/lib/config";
import { applyDiscount } from "@/lib/credit";
import type { ShopParams } from "@/lib/validators";

/**
 * Vitrin sorğuları — HƏR ŞEY yalnız bazadan oxunur.
 * Baza boşdursa səhifələr boş vəziyyət göstərir.
 *
 * Səhifənin əsas məlumatı `requiredRead` ilə oxunur: baza nasazlığı error boundary-ə
 * düşür, 404 və ya boş kataloq kimi görünmür. `safeRead` yalnız köməkçi bloklar üçündür.
 */

export { isInStock } from "@/lib/catalog/stock";

/* -------------------------------------------------------------------------- */
/*                        klientə ötürülən sadə tiplər                        */
/* -------------------------------------------------------------------------- */

export type ProductCard = {
  id: string;
  slug: string;
  model: string;
  brandName: string;
  brandSlug: string;
  /** Yekun nağd qiymət (endirim çıxılmış) */
  priceQepik: number;
  /** Endirim varsa nağd qiymətin əvvəlki dəyəri, yoxdursa null */
  oldPriceQepik: number | null;
  /** Yekun kredit qiyməti (endirim çıxılmış) */
  creditPriceQepik: number;
  /** Endirim varsa kredit qiymətinin əvvəlki dəyəri, yoxdursa null */
  creditOldPriceQepik: number | null;
  image: string | null;
  imageAlt: string | null;
  hoverImage: string | null;
  stock: number;
  trackStock: boolean;
  isNew: boolean;
  isBestseller: boolean;
  dialColor: string | null;
  caseMaterial: string | null;
};

export type ProductDetail = ProductCard & {
  reference: string | null;
  description: string | null;
  shortDesc: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  gender: Gender;
  movement: Movement | null;
  caseDiameterMm: number | null;
  strapMaterial: string | null;
  glassType: string | null;
  waterResistance: string | null;
  warrantyMonths: number | null;
  metaTitle: string | null;
  metaDescription: string | null;
  images: { url: string; alt: string | null }[];
  collections: { slug: string; name: string }[];
};

export type ProductListResult = {
  items: ProductCard[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

export type FilterOptions = {
  brands: { slug: string; name: string; count: number }[];
  categories: { slug: string; name: string; count: number }[];
  materials: string[];
  priceMinAzn: number;
  priceMaxAzn: number;
};

export type CatalogScope = {
  brandSlug?: string;
  categorySlug?: string;
  collectionSlug?: string;
};

/* -------------------------------------------------------------------------- */
/*                              Prisma seçiciləri                             */
/* -------------------------------------------------------------------------- */

const cardSelect = {
  id: true,
  slug: true,
  model: true,
  priceQepik: true,
  cashDiscountQepik: true,
  creditPriceQepik: true,
  creditDiscountQepik: true,
  stock: true,
  trackStock: true,
  isNew: true,
  isBestseller: true,
  dialColor: true,
  caseMaterial: true,
  brand: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true }, orderBy: { sortOrder: "asc" }, take: 2 },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

function toCard(p: CardRow): ProductCard {
  const cash = applyDiscount(p.priceQepik, p.cashDiscountQepik);
  const credit = applyDiscount(p.creditPriceQepik, p.creditDiscountQepik);

  return {
    id: p.id,
    slug: p.slug,
    model: p.model,
    brandName: p.brand.name,
    brandSlug: p.brand.slug,
    priceQepik: cash,
    oldPriceQepik: cash < p.priceQepik ? p.priceQepik : null,
    creditPriceQepik: credit,
    creditOldPriceQepik: credit < p.creditPriceQepik ? p.creditPriceQepik : null,
    image: p.images[0]?.url ?? null,
    imageAlt: p.images[0]?.alt ?? null,
    hoverImage: p.images[1]?.url ?? null,
    stock: p.stock,
    trackStock: p.trackStock,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    dialColor: p.dialColor,
    caseMaterial: p.caseMaterial,
  };
}

async function findCards(args: {
  where: Prisma.ProductWhereInput;
  orderBy: Prisma.ProductOrderByWithRelationInput[];
  take: number;
}): Promise<ProductCard[]> {
  const rows = await safeRead(
    () => prisma.product.findMany({ ...args, select: cardSelect }),
    [] as CardRow[],
  );
  return rows.map(toCard);
}

/** Baza xətası udulmur; `empty` yalnız DATABASE_URL təyin edilməyəndə qaytarılır. */
async function requiredRead<T>(fn: () => Promise<T>, empty: T): Promise<T> {
  return hasDatabaseUrl ? fn() : empty;
}

/** Brend/kolleksiya kartlarındakı say yalnız saytda görünən məhsulları əks etdirir */
const activeProductCount = { select: { products: { where: { isActive: true } } } };
const activeCollectionCount = {
  select: { products: { where: { product: { isActive: true } } } },
};

/* -------------------------------------------------------------------------- */
/*                               ana səhifə                                   */
/* -------------------------------------------------------------------------- */

export async function getFeaturedCollections(limit = 4) {
  return safeRead(
    () =>
      prisma.collection.findMany({
        where: { isActive: true, isFeatured: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        take: limit,
        select: {
          id: true,
          slug: true,
          name: true,
          tagline: true,
          imageUrl: true,
          _count: activeCollectionCount,
        },
      }),
    [],
  );
}

export async function getBestsellers(limit = 8): Promise<ProductCard[]> {
  const rows = await requiredRead(
    () =>
      prisma.product.findMany({
        where: { isActive: true, isBestseller: true },
        orderBy: [{ salesCount: "desc" }, { createdAt: "desc" }],
        take: limit,
        select: cardSelect,
      }),
    [] as CardRow[],
  );
  return rows.map(toCard);
}

export async function getNewArrivals(limit = 8): Promise<ProductCard[]> {
  const rows = await requiredRead(
    () =>
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: [{ isNew: "desc" }, { createdAt: "desc" }],
        take: limit,
        select: cardSelect,
      }),
    [] as CardRow[],
  );
  return rows.map(toCard);
}

export async function getBrandsWithCounts() {
  return requiredRead(
    () =>
      prisma.brand.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          country: true,
          logoUrl: true,
          description: true,
          _count: activeProductCount,
        },
      }),
    [],
  );
}

export async function getBanners(slot: "HERO" | "HOME_MID" | "SHOP_TOP") {
  return safeRead(
    () =>
      prisma.banner.findMany({
        where: { slot, isActive: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          title: true,
          subtitle: true,
          imageUrl: true,
          ctaLabel: true,
          ctaHref: true,
        },
      }),
    [],
  );
}

/* -------------------------------------------------------------------------- */
/*                                  katalog                                   */
/* -------------------------------------------------------------------------- */

function csv(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function scopeWhere(scope?: CatalogScope): Prisma.ProductWhereInput[] {
  const and: Prisma.ProductWhereInput[] = [];
  if (scope?.brandSlug) and.push({ brand: { slug: scope.brandSlug } });
  if (scope?.categorySlug) and.push({ category: { slug: scope.categorySlug } });
  if (scope?.collectionSlug) {
    and.push({ collections: { some: { collection: { slug: scope.collectionSlug } } } });
  }
  return and;
}

export function buildProductWhere(params: ShopParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };
  const and: Prisma.ProductWhereInput[] = [];

  // Hər söz ayrıca axtarılır ki, "brend + model" yazılışı da nəticə versin.
  const words = (params.q ?? "").split(/\s+/).filter(Boolean).slice(0, 6);
  for (const word of words) {
    and.push({
      OR: [
        { model: { contains: word, mode: "insensitive" } },
        { reference: { contains: word, mode: "insensitive" } },
        { shortDesc: { contains: word, mode: "insensitive" } },
        { brand: { name: { contains: word, mode: "insensitive" } } },
      ],
    });
  }

  const brands = csv(params.brand);
  if (brands.length) and.push({ brand: { slug: { in: brands } } });

  const categories = csv(params.category);
  if (categories.length) and.push({ category: { slug: { in: categories } } });

  const genders = csv(params.gender).filter((g): g is Gender =>
    ["MALE", "FEMALE", "UNISEX"].includes(g),
  );
  if (genders.length) and.push({ gender: { in: genders } });

  const materials = csv(params.material);
  if (materials.length) and.push({ caseMaterial: { in: materials } });

  // Qiymət filtri yekun (endirimli) nağd qiymətə görədir.
  if (params.min !== undefined || params.max !== undefined) {
    const price: Prisma.IntFilter = {};
    const toQepik = (azn: number) => Math.min(Math.round(azn * 100), 2_000_000_000);
    if (params.min !== undefined) price.gte = toQepik(params.min);
    if (params.max !== undefined) price.lte = toQepik(params.max);
    and.push({ finalPriceQepik: price });
  }

  if (params.stock === "1") {
    and.push({ OR: [{ trackStock: false }, { stock: { gt: 0 } }] });
  }

  if (and.length) where.AND = and;
  return where;
}

function buildOrderBy(sort: ShopParams["sort"]): Prisma.ProductOrderByWithRelationInput[] {
  // Sonda `id` — eyni dəyərli məhsullar səhifələr arasında təkrarlanmasın.
  switch (sort) {
    case "price-asc":
      return [{ finalPriceQepik: "asc" }, { id: "asc" }];
    case "price-desc":
      return [{ finalPriceQepik: "desc" }, { id: "asc" }];
    case "popular":
      return [{ salesCount: "desc" }, { viewCount: "desc" }, { createdAt: "desc" }, { id: "asc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }, { id: "asc" }];
  }
}

export async function getProducts(
  params: ShopParams,
  scope?: CatalogScope,
): Promise<ProductListResult> {
  const perPage = shopConfig.perPage;
  const where: Prisma.ProductWhereInput = {
    AND: [buildProductWhere(params), ...scopeWhere(scope)],
  };

  return requiredRead<ProductListResult>(
    async () => {
      const total = await prisma.product.count({ where });
      const totalPages = Math.max(1, Math.ceil(total / perPage));
      // Mövcud olmayan səhifə istənilibsə (məs. məhsul silinib) sonuncu göstərilir.
      const page = Math.min(params.page ?? 1, totalPages);
      const rows = await prisma.product.findMany({
        where,
        orderBy: buildOrderBy(params.sort),
        skip: (page - 1) * perPage,
        take: perPage,
        select: cardSelect,
      });
      return { items: rows.map(toCard), total, page, perPage, totalPages };
    },
    { items: [], total: 0, page: 1, perPage, totalPages: 1 },
  );
}

export async function getFilterOptions(): Promise<FilterOptions> {
  return safeRead<FilterOptions>(
    async () => {
      const [brands, categories, materialRows, agg] = await Promise.all([
        prisma.brand.findMany({
          where: { isActive: true, products: { some: { isActive: true } } },
          orderBy: { name: "asc" },
          select: { slug: true, name: true, _count: activeProductCount },
        }),
        prisma.category.findMany({
          where: { isActive: true, products: { some: { isActive: true } } },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { slug: true, name: true, _count: activeProductCount },
        }),
        prisma.product.findMany({
          where: { isActive: true, NOT: { caseMaterial: null } },
          distinct: ["caseMaterial"],
          select: { caseMaterial: true },
          orderBy: { caseMaterial: "asc" },
        }),
        prisma.product.aggregate({
          where: { isActive: true },
          _min: { finalPriceQepik: true },
          _max: { finalPriceQepik: true },
        }),
      ]);

      return {
        brands: brands.map((b) => ({ slug: b.slug, name: b.name, count: b._count.products })),
        categories: categories.map((c) => ({
          slug: c.slug,
          name: c.name,
          count: c._count.products,
        })),
        materials: materialRows
          .map((m) => m.caseMaterial)
          .filter((m): m is string => Boolean(m))
          .sort((a, b) => a.localeCompare(b, "az")),
        priceMinAzn: Math.floor((agg._min.finalPriceQepik ?? 0) / 100),
        priceMaxAzn: Math.ceil((agg._max.finalPriceQepik ?? 0) / 100),
      };
    },
    { brands: [], categories: [], materials: [], priceMinAzn: 0, priceMaxAzn: 0 },
  );
}

/* -------------------------------------------------------------------------- */
/*                               məhsul detalı                                */
/* -------------------------------------------------------------------------- */

const detailSelect = {
  ...cardSelect,
  images: { select: { url: true, alt: true }, orderBy: { sortOrder: "asc" } },
  reference: true,
  description: true,
  shortDesc: true,
  gender: true,
  movement: true,
  caseDiameterMm: true,
  strapMaterial: true,
  glassType: true,
  waterResistance: true,
  warrantyMonths: true,
  metaTitle: true,
  metaDescription: true,
  category: { select: { name: true, slug: true } },
  collections: { select: { collection: { select: { slug: true, name: true } } } },
} satisfies Prisma.ProductSelect;

/**
 * `cache` — metadata və səhifə eyni sorğunu bir dəfə edir.
 * Baza xətası udulmur: müvəqqəti nasazlıq "məhsul tapılmadı" (404) kimi görünməməlidir.
 */
export const getProductBySlug = cache(async (slug: string): Promise<ProductDetail | null> => {
  if (!hasDatabaseUrl) return null;
  const p = await prisma.product.findFirst({
    where: { slug, isActive: true },
    select: detailSelect,
  });
  if (!p) return null;

  return {
    ...toCard(p),
    reference: p.reference,
    description: p.description,
    shortDesc: p.shortDesc,
    categoryName: p.category?.name ?? null,
    categorySlug: p.category?.slug ?? null,
    gender: p.gender,
    movement: p.movement,
    caseDiameterMm: p.caseDiameterMm,
    strapMaterial: p.strapMaterial,
    glassType: p.glassType,
    waterResistance: p.waterResistance,
    warrantyMonths: p.warrantyMonths,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt })),
    collections: p.collections.map((c) => c.collection),
  };
});

export async function getRelatedProducts(
  product: ProductDetail,
  limit = 4,
): Promise<ProductCard[]> {
  const similar: Prisma.ProductWhereInput[] = [{ brand: { slug: product.brandSlug } }];
  if (product.categorySlug) similar.push({ category: { slug: product.categorySlug } });

  return findCards({
    where: { isActive: true, id: { not: product.id }, OR: similar },
    orderBy: [{ isBestseller: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
}

/** Seçilmişlər / "son baxdıqlarınız" — slug siyahısına görə (klientdən gəlir) */
export async function getProductsBySlugs(slugs: string[]): Promise<ProductCard[]> {
  if (!Array.isArray(slugs)) return [];
  const list = slugs
    .filter((s): s is string => typeof s === "string" && s.length > 0 && s.length <= 200)
    .slice(0, 60);
  if (!list.length) return [];

  const cards = await findCards({
    where: { slug: { in: list }, isActive: true },
    orderBy: [{ createdAt: "desc" }],
    take: list.length,
  });
  const order = new Map(list.map((s, i) => [s, i]));
  return cards.sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));
}

export async function incrementProductView(slug: string): Promise<void> {
  if (!hasDatabaseUrl) return;
  try {
    // `updatedAt` dəyişməsin deyə xam sorğu (sitemap lastModified ona əsaslanır).
    await prisma.$executeRaw`UPDATE "Product" SET "viewCount" = "viewCount" + 1 WHERE "slug" = ${slug}`;
  } catch {
    /* baxış sayğacı kritik deyil — səssiz keç */
  }
}

/* -------------------------------------------------------------------------- */
/*                         kolleksiya / brend səhifələri                      */
/* -------------------------------------------------------------------------- */

export async function getCollections() {
  return requiredRead(
    () =>
      prisma.collection.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          tagline: true,
          description: true,
          imageUrl: true,
          _count: activeCollectionCount,
        },
      }),
    [],
  );
}

export const getCollectionBySlug = cache(async (slug: string) =>
  requiredRead(
    () =>
      prisma.collection.findFirst({
        where: { slug, isActive: true },
        select: {
          id: true,
          slug: true,
          name: true,
          tagline: true,
          description: true,
          imageUrl: true,
        },
      }),
    null,
  ),
);

export const getBrandBySlug = cache(async (slug: string) =>
  requiredRead(
    () =>
      prisma.brand.findFirst({
        // Deaktiv brendin hələ aktiv məhsulu varsa, məhsuldakı brend linki 404 verməsin.
        where: { slug, OR: [{ isActive: true }, { products: { some: { isActive: true } } }] },
        select: {
          id: true,
          slug: true,
          name: true,
          country: true,
          description: true,
          logoUrl: true,
        },
      }),
    null,
  ),
);

export async function getCategoryBySlug(slug: string) {
  return requiredRead(
    () =>
      prisma.category.findFirst({
        where: { slug, isActive: true },
        select: { id: true, slug: true, name: true, description: true, imageUrl: true },
      }),
    null,
  );
}

/* -------------------------------------------------------------------------- */
/*                             məzmun səhifələri                              */
/* -------------------------------------------------------------------------- */

export async function getSitePage(slug: string) {
  return requiredRead(
    () =>
      prisma.sitePage.findUnique({
        where: { slug },
        select: { slug: true, title: true, body: true, isDraft: true, updatedAt: true },
      }),
    null,
  );
}

/** Sitemap üçün bütün aktiv slug-lar */
export async function getAllPublicSlugs() {
  return requiredRead(
    async () => {
      const [products, collections, brands] = await Promise.all([
        prisma.product.findMany({
          where: { isActive: true },
          select: { slug: true, updatedAt: true },
        }),
        prisma.collection.findMany({
          where: { isActive: true },
          select: { slug: true, updatedAt: true },
        }),
        prisma.brand.findMany({
          where: { isActive: true },
          select: { slug: true, updatedAt: true },
        }),
      ]);
      return { products, collections, brands };
    },
    { products: [], collections: [], brands: [] },
  );
}
