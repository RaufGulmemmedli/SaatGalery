import { prisma } from "@/lib/prisma";

/**
 * Admin paneli üçün oxuma sorğuları.
 * Hamısı `safeRead` SARĞISI OLMADAN işləyir — admin baza xətasını görməlidir,
 * səhifə error boundary-ə düşsün.
 */

export async function getDashboardStats() {
  const [orderCount, pendingCount, productCount, lowStock, revenue, recentOrders, topProducts] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true, trackStock: true, stock: { lte: 2 } } }),
      prisma.order.aggregate({
        where: { status: { not: "CANCELLED" } },
        _sum: { totalQepik: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          orderNo: true,
          fullName: true,
          status: true,
          totalQepik: true,
          createdAt: true,
        },
      }),
      prisma.product.findMany({
        where: { salesCount: { gt: 0 } },
        orderBy: { salesCount: "desc" },
        take: 5,
        select: {
          id: true,
          slug: true,
          model: true,
          salesCount: true,
          priceQepik: true,
          brand: { select: { name: true } },
        },
      }),
    ]);

  return {
    orderCount,
    pendingCount,
    productCount,
    lowStock,
    revenueQepik: revenue._sum.totalQepik ?? 0,
    recentOrders,
    topProducts,
  };
}

export async function listAdminProducts(query?: string, page = 1, perPage = 20) {
  const where = query
    ? {
        OR: [
          { model: { contains: query, mode: "insensitive" as const } },
          { reference: { contains: query, mode: "insensitive" as const } },
          { brand: { name: { contains: query, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        slug: true,
        model: true,
        priceQepik: true,
        stock: true,
        trackStock: true,
        isActive: true,
        isDemo: true,
        isNew: true,
        isBestseller: true,
        brand: { select: { name: true } },
        category: { select: { name: true } },
        images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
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

export async function listAdminOrders(status?: string, page = 1, perPage = 25) {
  const where =
    status && status !== "ALL"
      ? { status: status as "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" }
      : {};

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        orderNo: true,
        fullName: true,
        phone: true,
        city: true,
        status: true,
        paymentMethod: true,
        totalQepik: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getAdminOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });
}

export async function listCustomers(page = 1, perPage = 30) {
  const [rows, total] = await Promise.all([
    prisma.customer.findMany({
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        fullName: true,
        phone: true,
        email: true,
        city: true,
        createdAt: true,
        orders: { select: { totalQepik: true, status: true } },
      },
    }),
    prisma.customer.count(),
  ]);

  const items = rows.map((c) => ({
    id: c.id,
    fullName: c.fullName,
    phone: c.phone,
    email: c.email,
    city: c.city,
    createdAt: c.createdAt,
    orderCount: c.orders.length,
    spentQepik: c.orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((s, o) => s + o.totalQepik, 0),
  }));

  return { items, total, page, perPage, totalPages: Math.max(1, Math.ceil(total / perPage)) };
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
      isDemo: true,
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
      isDemo: true,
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
      isDemo: true,
      _count: { select: { products: true } },
    },
  });
}

export async function listAdminDiscounts() {
  return prisma.discount.findMany({ orderBy: { createdAt: "desc" } });
}

export async function listAdminBanners() {
  return prisma.banner.findMany({ orderBy: [{ slot: "asc" }, { sortOrder: "asc" }] });
}

export async function listAdminReviews() {
  return prisma.review.findMany({
    orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
    take: 200,
    select: {
      id: true,
      authorName: true,
      city: true,
      rating: true,
      body: true,
      isApproved: true,
      createdAt: true,
      product: { select: { model: true, brand: { select: { name: true } } } },
    },
  });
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
      lastLoginAt: true,
    },
  });
}

export async function listSitePages() {
  return prisma.sitePage.findMany({ orderBy: { slug: "asc" } });
}
