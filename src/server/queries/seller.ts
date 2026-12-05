import type { CreditRequestStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bakuEndOfToday } from "@/components/requests/format";
import { bakuDay } from "@/components/seller/datetime";
import { OPEN_STATUSES } from "@/server/credit/scope";

/**
 * Satıcı panelinin oxuma sorğuları.
 * Hər funksiya `sellerId` ilə məhdudlaşır — id HƏMİŞƏ sessiyadan gəlməlidir.
 * `safeRead` yoxdur: baza xətası error boundary-ə düşməlidir.
 */

const APPROVED_STATUSES: CreditRequestStatus[] = ["APPROVED", "COMPLETED"];

/** Şifrə hash-i heç vaxt seçilmir */
export function getSellerAccount(sellerId: string) {
  return prisma.seller.findUnique({
    where: { id: sellerId },
    select: { fullName: true, email: true, phone: true, code: true },
  });
}

export function getSellerNewRequestCount(sellerId: string) {
  return prisma.creditRequest.count({ where: { sellerId, status: "NEW" } });
}

export function getSellerUnreadMessageCount(sellerId: string) {
  return prisma.contactMessage.count({ where: { sellerId, sellerReadAt: null } });
}

const MESSAGES_PER_PAGE = 20;

export async function listSellerMessages(sellerId: string, page: number) {
  const total = await prisma.contactMessage.count({ where: { sellerId } });
  const totalPages = Math.max(1, Math.ceil(total / MESSAGES_PER_PAGE));
  const current = Math.min(Math.max(1, page), totalPages);
  const items = await prisma.contactMessage.findMany({
    where: { sellerId },
    orderBy: { createdAt: "desc" },
    skip: (current - 1) * MESSAGES_PER_PAGE,
    take: MESSAGES_PER_PAGE,
    select: {
      id: true,
      fullName: true,
      phone: true,
      email: true,
      subject: true,
      body: true,
      createdAt: true,
      sellerReadAt: true,
    },
  });
  return { items, total, page: current, totalPages };
}

export async function getSellerStats(sellerId: string) {
  const today = bakuDay();
  // Bu gün daxil olmaqla son 30 gün
  const fromDay = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);
  const fromInstant = new Date(fromDay.getTime() - 4 * 60 * 60 * 1000);

  const visits = (where: Prisma.SellerVisitWhereInput) =>
    prisma.sellerVisit
      .aggregate({ where: { sellerId, ...where }, _sum: { count: true } })
      .then((r) => r._sum.count ?? 0);
  const requests = (where: Prisma.CreditRequestWhereInput) =>
    prisma.creditRequest.count({ where: { sellerId, ...where } });

  const [
    visitsToday,
    visitsMonth,
    visitsTotal,
    requestsMonth,
    requestsTotal,
    approvedMonth,
    approvedTotal,
  ] = await Promise.all([
    visits({ day: today }),
    visits({ day: { gte: fromDay } }),
    visits({}),
    requests({ createdAt: { gte: fromInstant } }),
    requests({}),
    requests({ status: { in: APPROVED_STATUSES }, createdAt: { gte: fromInstant } }),
    requests({ status: { in: APPROVED_STATUSES } }),
  ]);

  return {
    visits: { today: visitsToday, month: visitsMonth, total: visitsTotal },
    requests: { month: requestsMonth, total: requestsTotal },
    approved: { month: approvedMonth, total: approvedTotal },
  };
}

export async function getSellerNewRequests(sellerId: string, take = 5) {
  const where: Prisma.CreditRequestWhereInput = { sellerId, status: "NEW" };
  const [total, rows] = await Promise.all([
    prisma.creditRequest.count({ where }),
    prisma.creditRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
      select: {
        id: true,
        requestNo: true,
        trackToken: true,
        firstName: true,
        lastName: true,
        phone: true,
        createdAt: true,
        paymentType: true,
        termMonths: true,
        creditTotalQepik: true,
        cashTotalQepik: true,
        hasActiveDelay: true,
        items: { select: { brandName: true, modelName: true, quantity: true } },
      },
    }),
  ]);
  return { total, rows };
}

/** Vaxtı çatan (gecikmiş və bu günə planlanan) zənglər */
export async function getSellerDueCalls(sellerId: string, take = 10) {
  const where: Prisma.CreditRequestWhereInput = {
    sellerId,
    status: { in: OPEN_STATUSES },
    nextCallAt: { lte: bakuEndOfToday() },
  };
  const [total, rows] = await Promise.all([
    prisma.creditRequest.count({ where }),
    prisma.creditRequest.findMany({
      where,
      orderBy: { nextCallAt: "asc" },
      take,
      select: {
        id: true,
        requestNo: true,
        firstName: true,
        lastName: true,
        phone: true,
        status: true,
        nextCallAt: true,
      },
    }),
  ]);
  return { total, rows };
}

/** "Konkret saatı paylaş" siyahısı üçün aktiv məhsullar */
export async function getSellerShareProducts() {
  const rows = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: [{ brand: { name: "asc" } }, { model: "asc" }],
    take: 1000,
    select: { slug: true, model: true, brand: { select: { name: true } } },
  });
  return rows.map((p) => ({ slug: p.slug, label: `${p.brand.name} ${p.model}` }));
}
