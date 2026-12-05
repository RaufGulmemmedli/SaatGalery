import type { CreditRequestStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bakuDay } from "@/components/seller/datetime";

export { getSiteOrigin } from "@/lib/site-origin";

/**
 * Admin: icmal, satıcılar, müştərilər, mesajlar üçün oxuma sorğuları.
 * İcazə yoxlaması çağıran səhifədədir. `passwordHash` heç vaxt seçilmir.
 */

/** Bağlanmamış sorğular */
export const OPEN_STATUSES: CreditRequestStatus[] = ["NEW", "CONTACTED", "REVIEWING", "APPROVED"];
/** İşlənməyə başlanmış, hələ bağlanmamış sorğular */
export const IN_PROGRESS_STATUSES: CreditRequestStatus[] = ["CONTACTED", "REVIEWING", "APPROVED"];

const requestRowSelect = {
  id: true,
  requestNo: true,
  status: true,
  firstName: true,
  lastName: true,
  phone: true,
  paymentType: true,
  termMonths: true,
  creditTotalQepik: true,
  cashTotalQepik: true,
  hasActiveDelay: true,
  nextCallAt: true,
  createdAt: true,
  seller: { select: { fullName: true } },
} satisfies Prisma.CreditRequestSelect;

export type RequestRow = Prisma.CreditRequestGetPayload<{ select: typeof requestRowSelect }>;

/* İcmal kartlarındakı say ilə açılan siyahı eyni şərtdən istifadə edir */
const REQUEST_GROUPS = {
  unassigned: {
    where: { sellerId: null, status: { in: OPEN_STATUSES } },
    orderBy: { createdAt: "asc" },
  },
  "in-progress": {
    where: { status: { in: IN_PROGRESS_STATUSES } },
    orderBy: { createdAt: "desc" },
  },
} satisfies Record<
  string,
  {
    where: Prisma.CreditRequestWhereInput;
    orderBy: Prisma.CreditRequestOrderByWithRelationInput;
  }
>;

export type RequestGroup = keyof typeof REQUEST_GROUPS;

const LOW_STOCK_WHERE: Prisma.ProductWhereInput = {
  isActive: true,
  trackStock: true,
  stock: { lte: 2 },
};

export async function getNavCounts(access: { requests: boolean; messages: boolean }) {
  const [newRequests, unreadMessages] = await Promise.all([
    access.requests ? prisma.creditRequest.count({ where: { status: "NEW" } }) : 0,
    access.messages ? prisma.contactMessage.count({ where: { isRead: false } }) : 0,
  ]);
  return { newRequests, unreadMessages };
}

/* ------------------------------------------------------------------- icmal */

export async function getRequestOverview() {
  const now = new Date();
  const overdueWhere: Prisma.CreditRequestWhereInput = {
    status: { in: OPEN_STATUSES },
    nextCallAt: { lte: now },
  };

  const [newCount, unassignedCount, inProgressCount, overdueCount, overdue, unassigned, recent] =
    await Promise.all([
      prisma.creditRequest.count({ where: { status: "NEW" } }),
      prisma.creditRequest.count({ where: REQUEST_GROUPS.unassigned.where }),
      prisma.creditRequest.count({ where: REQUEST_GROUPS["in-progress"].where }),
      prisma.creditRequest.count({ where: overdueWhere }),
      prisma.creditRequest.findMany({
        where: overdueWhere,
        orderBy: { nextCallAt: "asc" },
        take: 8,
        select: requestRowSelect,
      }),
      prisma.creditRequest.findMany({
        ...REQUEST_GROUPS.unassigned,
        take: 6,
        select: requestRowSelect,
      }),
      prisma.creditRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: requestRowSelect,
      }),
    ]);

  return { newCount, unassignedCount, inProgressCount, overdueCount, overdue, unassigned, recent };
}

export async function listRequestGroup(group: RequestGroup, page = 1, perPage = 20) {
  const { where, orderBy } = REQUEST_GROUPS[group];
  const total = await prisma.creditRequest.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(page, totalPages);
  const items = await prisma.creditRequest.findMany({
    where,
    orderBy,
    skip: (current - 1) * perPage,
    take: perPage,
    select: requestRowSelect,
  });
  return { items, total, page: current, totalPages };
}

export async function getCatalogOverview() {
  const [totalProducts, activeProducts, lowStock] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: LOW_STOCK_WHERE }),
  ]);
  return { totalProducts, activeProducts, lowStock };
}

export async function listLowStockProducts(page = 1, perPage = 20) {
  const total = await prisma.product.count({ where: LOW_STOCK_WHERE });
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(page, totalPages);
  const items = await prisma.product.findMany({
    where: LOW_STOCK_WHERE,
    orderBy: [{ stock: "asc" }, { model: "asc" }, { id: "asc" }],
    skip: (current - 1) * perPage,
    take: perPage,
    select: { id: true, model: true, stock: true, brand: { select: { name: true } } },
  });
  return { items, total, page: current, totalPages };
}

/* ---------------------------------------------------------------- satıcılar */

export type SellerStats = {
  /** Satış linkinin açılış sayı */
  visits: number;
  requests: number;
  open: number;
  /** Təsdiqlənən + rəsmiləşdirilən */
  approved: number;
  completed: number;
};

const emptyStats = (): SellerStats => ({
  visits: 0,
  requests: 0,
  open: 0,
  approved: 0,
  completed: 0,
});

function addStatus(stats: SellerStats, status: CreditRequestStatus, count: number) {
  stats.requests += count;
  if (OPEN_STATUSES.includes(status)) stats.open += count;
  if (status === "APPROVED" || status === "COMPLETED") stats.approved += count;
  if (status === "COMPLETED") stats.completed += count;
}

/** Son `days` günün ilk Bakı təqvim günü (bu gün daxil) — satıcı paneli ilə eyni hesab */
function sinceDays(days: number): Date {
  return new Date(bakuDay().getTime() - (days - 1) * 24 * 60 * 60 * 1000);
}

/**
 * `sinceDays` nəticəsi `SellerVisit.day` (tarix sütunu) üçündür. `createdAt` anı isə
 * Bakı gecə yarısından (UTC+4) sayılmalıdır — əks halda ilk günün 4 saatı itir.
 */
function bakuMidnight(day: Date): Date {
  return new Date(day.getTime() - 4 * 60 * 60 * 1000);
}

export async function listSellersWithStats(days?: number) {
  const since = days ? sinceDays(days) : undefined;

  const [sellers, visits, requests] = await Promise.all([
    prisma.seller.findMany({
      orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        code: true,
        isActive: true,
        lastLoginAt: true,
        _count: { select: { customers: true } },
      },
    }),
    prisma.sellerVisit.groupBy({
      by: ["sellerId"],
      where: since ? { day: { gte: since } } : {},
      _sum: { count: true },
    }),
    prisma.creditRequest.groupBy({
      by: ["sellerId", "status"],
      where: {
        sellerId: { not: null },
        ...(since ? { createdAt: { gte: bakuMidnight(since) } } : {}),
      },
      _count: { _all: true },
    }),
  ]);

  const stats = new Map<string, SellerStats>(sellers.map((s) => [s.id, emptyStats()]));
  for (const row of visits) {
    const entry = stats.get(row.sellerId);
    if (entry) entry.visits = row._sum.count ?? 0;
  }
  for (const row of requests) {
    const entry = row.sellerId ? stats.get(row.sellerId) : undefined;
    if (entry) addStatus(entry, row.status, row._count._all);
  }

  return sellers.map(({ _count, ...s }) => ({
    ...s,
    customerCount: _count.customers,
    stats: stats.get(s.id) ?? emptyStats(),
  }));
}

export async function getTopSellers(take = 5) {
  const sellers = await listSellersWithStats();
  return {
    activeCount: sellers.filter((s) => s.isActive).length,
    top: sellers
      .filter((s) => s.stats.requests > 0 || s.stats.visits > 0)
      .sort(
        (a, b) =>
          b.stats.completed - a.stats.completed ||
          b.stats.approved - a.stats.approved ||
          b.stats.requests - a.stats.requests ||
          b.stats.visits - a.stats.visits,
      )
      .slice(0, take),
  };
}

export async function getSellerDetail(id: string) {
  const seller = await prisma.seller.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      code: true,
      isActive: true,
      lockedUntil: true,
      lastLoginAt: true,
      createdAt: true,
      _count: { select: { customers: true, requests: true, messages: true } },
    },
  });
  if (!seller) return null;

  const since = sinceDays(30);
  const [visitsAll, visits30, byStatusAll, byStatus30, recent] = await Promise.all([
    prisma.sellerVisit.aggregate({ where: { sellerId: id }, _sum: { count: true } }),
    prisma.sellerVisit.aggregate({
      where: { sellerId: id, day: { gte: since } },
      _sum: { count: true },
    }),
    prisma.creditRequest.groupBy({ by: ["status"], where: { sellerId: id }, _count: { _all: true } }),
    prisma.creditRequest.groupBy({
      by: ["status"],
      where: { sellerId: id, createdAt: { gte: bakuMidnight(since) } },
      _count: { _all: true },
    }),
    prisma.creditRequest.findMany({
      where: { sellerId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: requestRowSelect,
    }),
  ]);

  const total = emptyStats();
  total.visits = visitsAll._sum.count ?? 0;
  for (const row of byStatusAll) addStatus(total, row.status, row._count._all);

  const last30 = emptyStats();
  last30.visits = visits30._sum.count ?? 0;
  for (const row of byStatus30) addStatus(last30, row.status, row._count._all);

  const { _count, ...rest } = seller;
  // Link kodu bir dəfə istifadə olunubsa dəyişdirilmir (updateSeller eyni qaydanı yoxlayır)
  const codeLocked = total.visits + _count.requests + _count.messages > 0;
  return {
    seller: { ...rest, customerCount: _count.customers },
    codeLocked,
    total,
    last30,
    recent,
  };
}

/** Köçürmə siyahısı üçün aktiv satıcılar */
export async function listActiveSellerOptions(excludeId?: string) {
  return prisma.seller.findMany({
    where: { isActive: true, ...(excludeId ? { id: { not: excludeId } } : {}) },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, code: true },
  });
}

export async function listSellerCodes(): Promise<string[]> {
  const rows = await prisma.seller.findMany({ select: { code: true } });
  return rows.map((r) => r.code);
}

/* --------------------------------------------------------------- müştərilər */

function customerWhere(query: string): Prisma.CustomerWhereInput {
  if (!query) return {};
  const or: Prisma.CustomerWhereInput[] = [{ fullName: { contains: query, mode: "insensitive" } }];

  // "050 123 45 67" yazılsa da bazadakı +99450… tapılsın
  if (/^[+\d\s()-]+$/.test(query)) {
    let digits = query.replace(/\D/g, "");
    if (digits.startsWith("994")) digits = digits.slice(3);
    else if (digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length >= 2) or.push({ phone: { contains: digits } });
  }
  return { OR: or };
}

export async function searchCustomers(query: string, page = 1, perPage = 25) {
  const where = customerWhere(query);
  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        fullName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
        seller: { select: { fullName: true } },
        _count: { select: { requests: true } },
      },
    }),
    prisma.customer.count({ where }),
  ]);
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getCustomerDetail(id: string) {
  return prisma.customer.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      phone: true,
      isActive: true,
      lockedUntil: true,
      lastLoginAt: true,
      createdAt: true,
      seller: { select: { id: true, fullName: true } },
      requests: { orderBy: { createdAt: "desc" }, take: 50, select: requestRowSelect },
    },
  });
}

/* ------------------------------------------------------------------ mesajlar */

export async function listMessages(unreadOnly: boolean, page = 1, perPage = 20) {
  const where: Prisma.ContactMessageWhereInput = unreadOnly ? { isRead: false } : {};
  const [items, total, unread] = await Promise.all([
    prisma.contactMessage.findMany({
      where,
      include: { seller: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.count({ where: { isRead: false } }),
  ]);
  return { items, total, unread, page, totalPages: Math.max(1, Math.ceil(total / perPage)) };
}
