import type { Prisma } from "@prisma/client";
import { prisma, safeRead, hasDatabaseUrl } from "@/lib/prisma";
import { shopConfig } from "@/lib/config";
import type { ShopParams } from "@/lib/validators";
import * as demo from "@/lib/catalog/demoCatalog";
import type { CatalogScope } from "@/lib/catalog/demoCatalog";

export type { CatalogScope };

/* -------------------------------------------------------------------------- */
/*                        klientə ötürülən sadə tiplər                        */
/* -------------------------------------------------------------------------- */

export type ProductCard = {
  id: string;
  slug: string;
  model: string;
  brandName: string;
  brandSlug: string;
  priceQepik: number;
  oldPriceQepik: number | null;
  image: string | null;
  imageAlt: string | null;
  hoverImage: string | null;
  stock: number;
  trackStock: boolean;
  isNew: boolean;
  isBestseller: boolean;
  isDemo: boolean;
  dialColor: string | null;
  caseMaterial: string | null;
};

export type ProductDetail = ProductCard & {
  reference: string | null;
  description: string | null;
  shortDesc: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  gender: "MALE" | "FEMALE" | "UNISEX";
  movement: string | null;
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

export function isInStock(p: Pick<ProductCard, "stock" | "trackStock">): boolean {
  return !p.trackStock || p.stock > 0;
}

/* -------------------------------------------------------------------------- */
/*                     baza / demo kataloq arasında keçid                     */
/* -------------------------------------------------------------------------- */

/**
 * Bazada ən azı bir aktiv məhsul varsa, HƏR ŞEY bazadan oxunur və demo kataloq
 * tamamilə söndürülür (filtr 0 nəticə qaytaranda demo məhsul sızmasın deyə).
 * Baza boşdursa və ya əlçatan deyilsə, sayt daxili demo kataloqla işləyir.
 */
let catalogCache: { real: boolean; at: number } | null = null;
const CATALOG_TTL_MS = 30_000;

export async function hasRealCatalog(): Promise<boolean> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.at < CATALOG_TTL_MS) return catalogCache.real;

  let real = false;
  if (hasDatabaseUrl) {
    try {
      real = (await prisma.product.count({ where: { isActive: true } })) > 0;
    } catch {
      real = false;
    }
  }
  catalogCache = { real, at: now };
  return real;
}

/** Admin məhsul əlavə/sildikdən sonra keçidi dərhal yeniləmək üçün */
export function resetCatalogCache(): void {
  catalogCache = null;
}

/* -------------------------------------------------------------------------- */
/*                              Prisma seçiciləri                             */
/* -------------------------------------------------------------------------- */

const cardSelect = {
  id: true,
  slug: true,
  model: true,
  priceQepik: true,
  oldPriceQepik: true,
  stock: true,
  trackStock: true,
  isNew: true,
  isBestseller: true,
  isDemo: true,
  dialColor: true,
  caseMaterial: true,
  brand: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true }, orderBy: { sortOrder: "asc" }, take: 2 },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

function toCard(p: CardRow): ProductCard {
  return {
    id: p.id,
    slug: p.slug,
    model: p.model,
    brandName: p.brand.name,
    brandSlug: p.brand.slug,
    priceQepik: p.priceQepik,
    oldPriceQepik: p.oldPriceQepik,
    image: p.images[0]?.url ?? null,
    imageAlt: p.images[0]?.alt ?? null,
    hoverImage: p.images[1]?.url ?? null,
    stock: p.stock,
    trackStock: p.trackStock,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isDemo: p.isDemo,
    dialColor: p.dialColor,
    caseMaterial: p.caseMaterial,
  };
}

/* -------------------------------------------------------------------------- */
/*                               ana səhifə                                   */
/* -------------------------------------------------------------------------- */

export async function getFeaturedCollections(limit = 4) {
  if (!(await hasRealCatalog())) return demo.demoCollections().slice(0, limit);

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
          isDemo: true,
          _count: { select: { products: true } },
        },
      }),
    [],
  );
}

export async function getBestsellers(limit = 8): Promise<ProductCard[]> {
  if (!(await hasRealCatalog())) return demo.demoBestsellers(limit);

  const rows = await safeRead(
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
  if (!(await hasRealCatalog())) return demo.demoNewArrivals(limit);

  const rows = await safeRead(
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

export async function getShowcaseProducts(limit = 3): Promise<ProductCard[]> {
  if (!(await hasRealCatalog())) return demo.demoShowcase(limit);

  const rows = await safeRead(
    () =>
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: [{ priceQepik: "desc" }],
        take: limit,
        select: cardSelect,
      }),
    [] as CardRow[],
  );
  return rows.map(toCard);
}

export async function getBrandsWithCounts() {
  if (!(await hasRealCatalog())) return demo.demoBrands();

  return safeRead(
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
          isDemo: true,
          _count: { select: { products: { where: { isActive: true } } } },
        },
      }),
    [],
  );
}

export async function getApprovedReviews(limit = 6) {
  // Rəylər heç vaxt uydurulmur — demo rejimində də boş qalır.
  return safeRead(
    () =>
      prisma.review.findMany({
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
        take: limit,
        select: {
          id: true,
          authorName: true,
          city: true,
          rating: true,
          body: true,
          createdAt: true,
          product: { select: { model: true, slug: true, brand: { select: { name: true } } } },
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

function scopeWhere(scope?: CatalogScope): Prisma.ProductWhereInput | undefined {
  if (!scope) return undefined;
  const and: Prisma.ProductWhereInput[] = [];
  if (scope.brandSlug) and.push({ brand: { slug: scope.brandSlug } });
  if (scope.categorySlug) and.push({ category: { slug: scope.categorySlug } });
  if (scope.collectionSlug) {
    and.push({ collections: { some: { collection: { slug: scope.collectionSlug } } } });
  }
  return and.length ? { AND: and } : undefined;
}

export function buildProductWhere(params: ShopParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true };
  const and: Prisma.ProductWhereInput[] = [];

  if (params.q) {
    and.push({
      OR: [
        { model: { contains: params.q, mode: "insensitive" } },
        { reference: { contains: params.q, mode: "insensitive" } },
        { shortDesc: { contains: params.q, mode: "insensitive" } },
        { brand: { name: { contains: params.q, mode: "insensitive" } } },
      ],
    });
  }

  const brands = csv(params.brand);
  if (brands.length) and.push({ brand: { slug: { in: brands } } });

  const categories = csv(params.category);
  if (categories.length) and.push({ category: { slug: { in: categories } } });

  const genders = csv(params.gender).filter((g): g is "MALE" | "FEMALE" | "UNISEX" =>
    ["MALE", "FEMALE", "UNISEX"].includes(g),
  );
  if (genders.length) and.push({ gender: { in: genders } });

  const materials = csv(params.material);
  if (materials.length) and.push({ caseMaterial: { in: materials } });

  if (params.min !== undefined || params.max !== undefined) {
    const price: Prisma.IntFilter = {};
    if (params.min !== undefined) price.gte = Math.round(params.min * 100);
    if (params.max !== undefined) price.lte = Math.round(params.max * 100);
    and.push({ priceQepik: price });
  }

  if (params.stock === "1") {
    and.push({ OR: [{ trackStock: false }, { stock: { gt: 0 } }] });
  }

  if (and.length) where.AND = and;
  return where;
}

function buildOrderBy(sort: ShopParams["sort"]): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ priceQepik: "asc" }];
    case "price-desc":
      return [{ priceQepik: "desc" }];
    case "popular":
      return [{ salesCount: "desc" }, { viewCount: "desc" }, { createdAt: "desc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }];
  }
}

export async function getProducts(
  params: ShopParams,
  scope?: CatalogScope,
): Promise<ProductListResult> {
  if (!(await hasRealCatalog())) return demo.demoGetProducts(params, scope);

  const page = params.page ?? 1;
  const perPage = shopConfig.perPage;
  const base = buildProductWhere(params);
  const extra = scopeWhere(scope);
  const where: Prisma.ProductWhereInput = extra ? { AND: [base, extra] } : base;

  const [rows, total] = await safeRead(
    () =>
      prisma.$transaction([
        prisma.product.findMany({
          where,
          orderBy: buildOrderBy(params.sort),
          skip: (page - 1) * perPage,
          take: perPage,
          select: cardSelect,
        }),
        prisma.product.count({ where }),
      ]),
    [[], 0] as [CardRow[], number],
  );

  return {
    items: rows.map(toCard),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getFilterOptions(): Promise<FilterOptions> {
  if (!(await hasRealCatalog())) return demo.demoFilterOptions();

  return safeRead(
    async () => {
      const [brands, categories, materialRows, agg] = await Promise.all([
        prisma.brand.findMany({
          where: { isActive: true, products: { some: { isActive: true } } },
          orderBy: { name: "asc" },
          select: {
            slug: true,
            name: true,
            _count: { select: { products: { where: { isActive: true } } } },
          },
        }),
        prisma.category.findMany({
          where: { isActive: true, products: { some: { isActive: true } } },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: {
            slug: true,
            name: true,
            _count: { select: { products: { where: { isActive: true } } } },
          },
        }),
        prisma.product.findMany({
          where: { isActive: true, NOT: { caseMaterial: null } },
          distinct: ["caseMaterial"],
          select: { caseMaterial: true },
          orderBy: { caseMaterial: "asc" },
        }),
        prisma.product.aggregate({
          where: { isActive: true },
          _min: { priceQepik: true },
          _max: { priceQepik: true },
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
        priceMinAzn: Math.floor((agg._min.priceQepik ?? 0) / 100),
        priceMaxAzn: Math.ceil((agg._max.priceQepik ?? 0) / 100),
      };
    },
    { brands: [], categories: [], materials: [], priceMinAzn: 0, priceMaxAzn: 0 },
  );
}

/* -------------------------------------------------------------------------- */
/*                               məhsul detalı                                */
/* -------------------------------------------------------------------------- */

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  if (!(await hasRealCatalog())) return demo.demoProductBySlug(slug);

  const p = await safeRead(
    () =>
      prisma.product.findFirst({
        where: { slug, isActive: true },
        select: {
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
        },
      }),
    null,
  );

  if (!p) return null;

  const cardRow: CardRow = {
    id: p.id,
    slug: p.slug,
    model: p.model,
    priceQepik: p.priceQepik,
    oldPriceQepik: p.oldPriceQepik,
    stock: p.stock,
    trackStock: p.trackStock,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isDemo: p.isDemo,
    dialColor: p.dialColor,
    caseMaterial: p.caseMaterial,
    brand: p.brand,
    images: p.images.slice(0, 2),
  };

  return {
    ...toCard(cardRow),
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
}

export async function getRelatedProducts(
  product: ProductDetail,
  limit = 4,
): Promise<ProductCard[]> {
  if (!(await hasRealCatalog())) return demo.demoRelated(product, limit);

  const rows = await safeRead(
    () =>
      prisma.product.findMany({
        where: {
          isActive: true,
          id: { not: product.id },
          OR: [
            product.categorySlug ? { category: { slug: product.categorySlug } } : {},
            { brand: { slug: product.brandSlug } },
          ].filter((o) => Object.keys(o).length > 0),
        },
        orderBy: [{ isBestseller: "desc" }, { createdAt: "desc" }],
        take: limit,
        select: cardSelect,
      }),
    [] as CardRow[],
  );
  return rows.map(toCard);
}

/** Wishlist / "son baxdıqlarınız" — slug siyahısına görə */
export async function getProductsBySlugs(slugs: string[]): Promise<ProductCard[]> {
  if (!slugs.length) return [];
  if (!(await hasRealCatalog())) return demo.demoProductsBySlugs(slugs);

  const rows = await safeRead(
    () =>
      prisma.product.findMany({
        where: { slug: { in: slugs.slice(0, 60) }, isActive: true },
        select: cardSelect,
      }),
    [] as CardRow[],
  );
  const cards = rows.map(toCard);
  const order = new Map(slugs.map((s, i) => [s, i]));
  return cards.sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));
}

export async function incrementProductView(slug: string): Promise<void> {
  if (!hasDatabaseUrl) return;
  try {
    await prisma.product.updateMany({ where: { slug }, data: { viewCount: { increment: 1 } } });
  } catch {
    /* baxış sayğacı kritik deyil — səssiz keç */
  }
}

/* -------------------------------------------------------------------------- */
/*                         kolleksiya / brend səhifələri                      */
/* -------------------------------------------------------------------------- */

export async function getCollections() {
  if (!(await hasRealCatalog())) return demo.demoCollections();

  return safeRead(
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
          isDemo: true,
          _count: { select: { products: true } },
        },
      }),
    [],
  );
}

export async function getCollectionBySlug(slug: string) {
  if (!(await hasRealCatalog())) return demo.demoCollectionBySlug(slug);

  return safeRead(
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
          isDemo: true,
        },
      }),
    null,
  );
}

export async function getBrandBySlug(slug: string) {
  if (!(await hasRealCatalog())) return demo.demoBrandBySlug(slug);

  return safeRead(
    () =>
      prisma.brand.findFirst({
        where: { slug, isActive: true },
        select: {
          id: true,
          slug: true,
          name: true,
          country: true,
          description: true,
          logoUrl: true,
          isDemo: true,
        },
      }),
    null,
  );
}

export async function getCategoryBySlug(slug: string) {
  if (!(await hasRealCatalog())) return demo.demoCategoryBySlug(slug);

  return safeRead(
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
  return safeRead(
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
  if (!(await hasRealCatalog())) return demo.demoPublicSlugs();

  return safeRead(
    async () => {
      const [products, collections, brands] = await Promise.all([
        prisma.product.findMany({
          where: { isActive: true },
          select: { slug: true, updatedAt: true },
        }),
        prisma.collection.findMany({ where: { isActive: true }, select: { slug: true } }),
        prisma.brand.findMany({ where: { isActive: true }, select: { slug: true } }),
      ]);
      return { products, collections, brands };
    },
    { products: [], collections: [], brands: [] },
  );
}
