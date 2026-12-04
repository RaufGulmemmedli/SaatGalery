import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  CUSTOMER_COOKIE,
  CUSTOMER_TTL_SECONDS,
  SELLER_COOKIE,
  SELLER_TTL_SECONDS,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  passwordVersion,
  signCustomerToken,
  signSellerToken,
  signSessionToken,
  verifyCustomerToken,
  verifySellerToken,
  verifySessionToken,
  type CustomerSession,
  type SellerSession,
  type SessionUser,
} from "./session";
import { prisma } from "./prisma";
import { can, type Permission } from "./rbac";

/**
 * Server tərəfli sessiya köməkçiləri — YALNIZ server komponent / server action /
 * route handler. Klient komponentləri `@/lib/rbac`, middleware `@/lib/session`
 * faylını import edir.
 *
 * Hər oxumada hesab bazadan yoxlanılır: deaktiv edilən və ya şifrəsi dəyişən
 * istifadəçinin köhnə sessiyası dərhal etibarsız olur.
 */

export { SESSION_COOKIE, verifySessionToken, signSessionToken, passwordVersion };
export type { SessionUser, SellerSession, CustomerSession };
export { can, permissionsFor } from "./rbac";
export type { Permission } from "./rbac";

async function writeCookie(name: string, value: string, maxAge: number) {
  const store = await cookies();
  store.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

async function readCookie(name: string) {
  return (await cookies()).get(name)?.value;
}

export class AuthError extends Error {
  constructor(public kind: "unauthenticated" | "forbidden") {
    super(kind);
    this.name = "AuthError";
  }
}

/* ------------------------------------------------------------------ admin -- */

export async function getSession(): Promise<SessionUser | null> {
  const token = await readCookie(SESSION_COOKIE);
  const s = token ? await verifySessionToken(token) : null;
  if (!s) return null;
  const u = await prisma.adminUser.findUnique({ where: { id: s.id } });
  if (!u || !u.isActive || passwordVersion(u.passwordHash) !== s.pv) return null;
  return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, pv: s.pv };
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  await writeCookie(SESSION_COOKIE, await signSessionToken(user), SESSION_TTL_SECONDS);
}

export async function clearSessionCookie(): Promise<void> {
  await writeCookie(SESSION_COOKIE, "", 0);
}

/** Admin server action-larının ilk sətri. İcazə yoxdursa xəta atır. */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new AuthError("unauthenticated");
  if (!can(user.role, permission)) throw new AuthError("forbidden");
  return user;
}

/* ----------------------------------------------------------------- satıcı -- */

export async function getSeller(): Promise<SellerSession | null> {
  const token = await readCookie(SELLER_COOKIE);
  const s = token ? await verifySellerToken(token) : null;
  if (!s) return null;
  const u = await prisma.seller.findUnique({ where: { id: s.id } });
  if (!u || !u.isActive || passwordVersion(u.passwordHash) !== s.pv) return null;
  return { id: u.id, email: u.email, fullName: u.fullName, pv: s.pv };
}

/** Satıcı server action / route-ları üçün */
export async function requireSeller(): Promise<SellerSession> {
  const seller = await getSeller();
  if (!seller) throw new AuthError("unauthenticated");
  return seller;
}

/** Satıcı səhifələri üçün: sessiya yoxdursa girişə yönləndirir */
export async function requireSellerPage(): Promise<SellerSession> {
  const seller = await getSeller();
  // `expired=1` middleware-ə köhnə cookie-ni silməyi bildirir (redirect dövrü olmasın)
  if (!seller) redirect("/seller/login?expired=1");
  return seller;
}

export async function setSellerCookie(u: SellerSession): Promise<void> {
  await writeCookie(SELLER_COOKIE, await signSellerToken(u), SELLER_TTL_SECONDS);
}

export async function clearSellerCookie(): Promise<void> {
  await writeCookie(SELLER_COOKIE, "", 0);
}

/* ---------------------------------------------------------------- müştəri -- */

export async function getCustomer(): Promise<CustomerSession | null> {
  const token = await readCookie(CUSTOMER_COOKIE);
  const s = token ? await verifyCustomerToken(token) : null;
  if (!s) return null;
  const u = await prisma.customer.findUnique({ where: { id: s.id } });
  if (!u || !u.isActive || passwordVersion(u.passwordHash) !== s.pv) return null;
  return { id: u.id, phone: u.phone, fullName: u.fullName, pv: s.pv };
}

export async function requireCustomer(): Promise<CustomerSession> {
  const customer = await getCustomer();
  if (!customer) throw new AuthError("unauthenticated");
  return customer;
}

export async function setCustomerCookie(u: CustomerSession): Promise<void> {
  await writeCookie(CUSTOMER_COOKIE, await signCustomerToken(u), CUSTOMER_TTL_SECONDS);
}

export async function clearCustomerCookie(): Promise<void> {
  await writeCookie(CUSTOMER_COOKIE, "", 0);
}
