import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { SELLER_CODE_PATTERN } from "./seller-code";

/** Satıcı linki: /s/{code} → `sg_ref` cookie (30 gün). Dəyər: `{code}~{klik vaxtı, ms}`. */
export const REF_COOKIE = "sg_ref";
export const REF_TTL_SECONDS = 60 * 60 * 24 * 30;

/** `~` link kodunda ola bilməz, ona görə ayırıcı kimi təhlükəsizdir */
export function refCookieValue(code: string, clickedAt: number = Date.now()): string {
  return `${code}~${clickedAt}`;
}

export type Referral = {
  sellerId: string;
  /** Linkin açıldığı vaxt; vaxtsız (köhnə formatlı) cookie ən köhnə klik sayılır */
  clickedAt: Date;
};

/** Hazırkı ziyarətçinin gəldiyi aktiv satıcı və klik vaxtı (yoxdursa null). */
export async function getReferral(): Promise<Referral | null> {
  const value = (await cookies()).get(REF_COOKIE)?.value;
  if (!value) return null;
  const [code, time] = value.split("~");
  if (!SELLER_CODE_PATTERN.test(code)) return null;
  const seller = await prisma.seller.findFirst({
    where: { code, isActive: true },
    select: { id: true },
  });
  if (!seller) return null;
  const ms = Number(time);
  return {
    sellerId: seller.id,
    clickedAt: new Date(Number.isInteger(ms) && ms > 0 ? Math.min(ms, Date.now()) : 0),
  };
}
