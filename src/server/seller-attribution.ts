import type { Prisma } from "@prisma/client";
import { getCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getReferral, type Referral } from "@/lib/referral";

/**
 * "Bu ziyarətçi hansı satıcınındır?" — YALNIZ server. Sorğu və əlaqə mesajı
 * eyni qayda ilə bağlanır.
 */

/**
 * Link cookie-si yalnız admin köçürməsindən və sonuncu girişdən (istənilən cihazda)
 * sonra açılıbsa müştərinin saxlanmış satıcısından üstündür; aktiv saxlanmış satıcı
 * yoxdursa, köçürmədən sonrakı istənilən link keçərlidir. Əks halda saxlanmış aktiv
 * satıcı, o da yoxdursa təyin edilmir.
 */
export async function resolveSellerId(
  db: Prisma.TransactionClient,
  customerId: string,
  referral: Referral | null,
): Promise<{ sellerId: string | null; fromLink: boolean }> {
  const row = await db.customer.findUnique({
    where: { id: customerId },
    select: {
      lastLoginAt: true,
      sellerMovedAt: true,
      seller: { select: { id: true, isActive: true } },
    },
  });
  const stored = row?.seller?.isActive ? row.seller.id : null;

  const useLink =
    referral !== null &&
    (!row?.sellerMovedAt || referral.clickedAt > row.sellerMovedAt) &&
    (!stored || !row?.lastLoginAt || referral.clickedAt >= row.lastLoginAt);

  return useLink
    ? { sellerId: referral.sellerId, fromLink: true }
    : { sellerId: stored, fromLink: false };
}

/** Hazırkı ziyarətçinin aktiv satıcısı. Alınmasa null — səhifə və mesaj buna görə dayanmır. */
export async function getVisitorSeller() {
  try {
    const [referral, customer] = await Promise.all([getReferral(), getCustomer()]);
    const sellerId = customer
      ? (await resolveSellerId(prisma, customer.id, referral)).sellerId
      : (referral?.sellerId ?? null);
    if (!sellerId) return null;
    return await prisma.seller.findFirst({
      where: { id: sellerId, isActive: true },
      select: { id: true, fullName: true, phone: true },
    });
  } catch (error) {
    console.error("[seller-attribution]", error);
    return null;
  }
}
