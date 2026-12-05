import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildRequestWhere, type RequestFilters } from "./filters";
import { scopeWhere, type Viewer } from "./scope";

/**
 * Sorğuların oxunması — YALNIZ server. Çağıran səhifə əvvəlcə sessiyanı yoxlayıb
 * `Viewer` yaratmalıdır. Vəsiqə fayllarının yolu heç vaxt buradan qaytarılmır.
 */

export const REQUESTS_PER_PAGE = 20;

export async function listRequests(viewer: Viewer, filters: RequestFilters) {
  const where = buildRequestWhere(filters, viewer);

  const [total, grouped] = await Promise.all([
    prisma.creditRequest.count({ where }),
    prisma.creditRequest.groupBy({
      by: ["status"],
      where: buildRequestWhere(filters, viewer, { ignoreStatus: true }),
      _count: { _all: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / REQUESTS_PER_PAGE));
  const page = Math.min(filters.page, totalPages);

  const rows = await prisma.creditRequest.findMany({
    where,
    orderBy: filters.due ? [{ nextCallAt: "asc" }] : [{ createdAt: "desc" }],
    skip: (page - 1) * REQUESTS_PER_PAGE,
    take: REQUESTS_PER_PAGE,
    select: {
      id: true,
      requestNo: true,
      trackToken: true,
      status: true,
      createdAt: true,
      firstName: true,
      lastName: true,
      phone: true,
      customerId: true,
      customer: { select: { phone: true } },
      hasActiveDelay: true,
      nextCallAt: true,
      paymentType: true,
      termMonths: true,
      creditTotalQepik: true,
      cashTotalQepik: true,
      seller: { select: { fullName: true } },
      items: { select: { brandName: true, modelName: true, quantity: true } },
    },
  });

  // Təkrar sorğu nişanı: yalnız "var/yox" məlumatı istifadə olunur.
  // Şərt detal səhifəsi ilə eynidir: eyni müştəri, ya da sorğu / hesab nömrəsi.
  // Satıcının forması ilə gələn sorğuda hesab yoxdur
  const customerIds = rows.flatMap((r) => (r.customerId ? [r.customerId] : []));
  const [byPhone, byCustomer] = rows.length
    ? await Promise.all([
        prisma.creditRequest.groupBy({
          by: ["phone"],
          where: {
            phone: { in: rows.flatMap((r) => (r.customer ? [r.phone, r.customer.phone] : [r.phone])) },
          },
          _count: { _all: true },
        }),
        prisma.creditRequest.groupBy({
          by: ["customerId"],
          where: { customerId: { in: customerIds } },
          _count: { _all: true },
        }),
      ])
    : [[], []];

  const phoneCounts = new Map(byPhone.map((g) => [g.phone, g._count._all]));
  const dupCustomers = new Set(
    byCustomer.filter((g) => g._count._all > 1).map((g) => g.customerId),
  );

  const counts: Partial<Record<string, number>> = {};
  for (const g of grouped) counts[g.status] = g._count._all;

  return {
    total,
    page,
    totalPages,
    counts,
    allCount: grouped.reduce((sum, g) => sum + g._count._all, 0),
    items: rows.map(({ customerId, customer, seller, ...r }) => ({
      ...r,
      viaForm: customerId === null,
      sellerName: seller?.fullName ?? null,
      hasDuplicate:
        (customerId !== null && dupCustomers.has(customerId)) ||
        // sorğunun öz nömrəsi sayğacda özünü də sayır
        (phoneCounts.get(r.phone) ?? 0) > 1 ||
        (customer !== null && customer.phone !== r.phone && phoneCounts.has(customer.phone)),
    })),
  };
}

export type RequestList = Awaited<ReturnType<typeof listRequests>>;

const eventSelect = {
  id: true,
  type: true,
  status: true,
  note: true,
  actorKind: true,
  actorId: true,
  actorName: true,
  createdAt: true,
} satisfies Prisma.CreditRequestEventSelect;

export async function getRequestDetail(viewer: Viewer, id: string) {
  const request = await prisma.creditRequest.findFirst({
    where: { AND: [{ id }, scopeWhere(viewer)] },
    select: {
      id: true,
      requestNo: true,
      trackToken: true,
      status: true,
      createdAt: true,
      firstName: true,
      lastName: true,
      phone: true,
      address: true,
      hasActiveDelay: true,
      consentAt: true,
      paymentType: true,
      termMonths: true,
      cashTotalQepik: true,
      creditTotalQepik: true,
      closeReason: true,
      nextCallAt: true,
      customerId: true,
      sellerId: true,
      customer: { select: { fullName: true, phone: true, isActive: true } },
      seller: { select: { fullName: true, phone: true, isActive: true } },
      items: {
        select: {
          id: true,
          brandName: true,
          modelName: true,
          slug: true,
          imageUrl: true,
          cashPriceQepik: true,
          creditPriceQepik: true,
          quantity: true,
        },
      },
      contacts: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, phone: true, relation: true },
      },
      events: {
        // Sənəd baxışları ayrıca oxunur ki, qeyd və statusları siyahıdan çıxarmasın
        where: { type: { not: "DOCUMENT_VIEW" } },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: eventSelect,
      },
    },
  });
  if (!request) return null;

  const sameCustomerOrPhone = {
    id: { not: request.id },
    OR: [
      // `customerId: null` şərti bütün hesabsız sorğuları "təkrar" sayardı
      ...(request.customerId ? [{ customerId: request.customerId }] : []),
      { phone: { in: [request.phone, ...(request.customer ? [request.customer.phone] : [])] } },
    ],
  };

  const visibleWhere = { AND: [sameCustomerOrPhone, scopeWhere(viewer)] };
  const [visibleDuplicates, visibleCount, totalDuplicates] = await Promise.all([
    prisma.creditRequest.findMany({
      where: visibleWhere,
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        requestNo: true,
        status: true,
        createdAt: true,
        firstName: true,
        lastName: true,
        seller: { select: { fullName: true } },
      },
    }),
    prisma.creditRequest.count({ where: visibleWhere }),
    prisma.creditRequest.count({ where: sameCustomerOrPhone }),
  ]);

  // Satıcı sənəd baxışı jurnalını görmür
  const views =
    viewer.area === "admin"
      ? await prisma.creditRequestEvent.findMany({
          where: { requestId: request.id, type: "DOCUMENT_VIEW" },
          orderBy: { createdAt: "desc" },
          take: 200,
          select: eventSelect,
        })
      : [];

  const events = [...request.events, ...views]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map(({ actorId, ...e }) => {
      if (viewer.area !== "seller") return e;
      return {
        ...e,
        // Əvvəlki satıcıların adı göstərilmir (boş ad = "Başqa satıcı")
        actorName: e.actorKind === "SELLER" && actorId !== viewer.id ? "" : e.actorName,
        // Təyinat qeydində başqa satıcıların adı ola bilər
        note: e.type === "ASSIGNED" ? "Sorğunun satıcı təyinatı dəyişdi." : e.note,
      };
    });

  return {
    ...request,
    events,
    duplicates: {
      items: visibleDuplicates.map(({ seller, ...d }) => ({
        ...d,
        sellerName: seller?.fullName ?? null,
      })),
      /** satıcının görə bilmədiyi başqa sorğular da var */
      hasHidden: totalDuplicates > visibleCount,
    },
  };
}

export type RequestDetail = NonNullable<Awaited<ReturnType<typeof getRequestDetail>>>;

/** Təyinat və filtr siyahıları — yalnız admin səhifələri üçün */
export function listSellerOptions() {
  return prisma.seller.findMany({
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    select: { id: true, fullName: true, isActive: true },
  });
}

export type SellerOption = Awaited<ReturnType<typeof listSellerOptions>>[number];
