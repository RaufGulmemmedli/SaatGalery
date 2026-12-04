import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Admin paneli üçün oxuma sorğuları.
 * Hamısı `safeRead` SARĞISI OLMADAN işləyir — admin baza xətasını görməlidir,
 * səhifə error boundary-ə düşsün.
 * İcazə yoxlaması bu funksiyaları çağıran səhifənin öhdəsindədir.
 */

export const PRODUCT_FILTERS = ["all", "discounted", "hidden", "soldout"] as const;
export type ProductFilter = (typeof PRODUCT_FILTERS)[number];

const FILTER_WHERE: Record<ProductFilter, Prisma.ProductWhereInput> = {
  all: {},
  discounted: { OR: [{ cashDiscountQepik: { gt: 0 } }, { creditDiscountQepik: { gt: 0 } }] },
  hidden: { isActive: false },
  soldout: { trackStock: true, stock: { lte: 0 } },
};

export async function listAdminProducts(
  query?: string,
  page = 1,
  filter: ProductFilter = "all",
  perPage = 20,
) {
  // Hər söz ayrıca axtarılır ki, "Omega Seamaster" (brend + model) tapılsın.
  const words = (query ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const where: Prisma.ProductWhereInput = {
    AND: [
      FILTER_WHERE[filter],
      ...words.map((word) => ({
        OR: [
          { model: { contains: word, mode: "insensitive" as const } },
          { reference: { contains: word, mode: "insensitive" as const } },
          { brand: { name: { contains: word, mode: "insensitive" as const } } },
        ],
      })),
    ],
  };

  const total = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);

  const items = await prisma.product.findMany({
    where,
    // Sabit sıra: sürətli endirimdən sonra məhsul başqa səhifəyə keçməsin
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (current - 1) * perPage,
    take: perPage,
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
      isActive: true,
      isNew: true,
      isBestseller: true,
      brand: { select: { name: true } },
      category: { select: { name: true } },
      images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  return { items, total, page: current, perPage, totalPages };
}

export async function getAdminProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      collections: { select: { collectionId: true } },
    },
  });
}

export async function getProductFormOptions() {
  const [brands, categories, collections] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.collection.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return { brands, categories, collections };
}

export async function listAdminBrands() {
  return prisma.brand.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      country: true,
      logoUrl: true,
      description: true,
      sortOrder: true,
      isActive: true,
      _count: { select: { products: true } },
    },
  });
}

export async function listAdminCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      sortOrder: true,
      isActive: true,
      _count: { select: { products: true } },
    },
  });
}

export async function listAdminCollections() {
  return prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      tagline: true,
      description: true,
      imageUrl: true,
      sortOrder: true,
      isFeatured: true,
      isActive: true,
      _count: { select: { products: true } },
    },
  });
}

export async function listAdminBanners() {
  return prisma.banner.findMany({ orderBy: [{ slot: "asc" }, { sortOrder: "asc" }] });
}

export async function listAdminUsers() {
  return prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      lockedUntil: true,
      lastLoginAt: true,
    },
  });
}

export async function listSitePages() {
  return prisma.sitePage.findMany({ orderBy: { slug: "asc" } });
}
