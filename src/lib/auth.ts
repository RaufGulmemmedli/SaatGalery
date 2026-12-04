import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionUser,
} from "./session";
import { can, type Permission } from "./rbac";

/**
 * Server tərəfli sessiya köməkçiləri.
 * `next/headers` istifadə etdiyi üçün YALNIZ server komponent / server action-dan
 * çağırıla bilər. Klient komponentləri `@/lib/rbac`, middleware `@/lib/session`
 * faylını import edir.
 */

export { SESSION_COOKIE, verifySessionToken, signSessionToken };
export type { SessionUser };
export { can, permissionsFor } from "./rbac";
export type { Permission } from "./rbac";

/** Server component / server action daxilində cari admini qaytarır */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await signSessionToken(user);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}

export class AuthError extends Error {
  constructor(public kind: "unauthenticated" | "forbidden") {
    super(kind);
    this.name = "AuthError";
  }
}

/** Server action-ların ilk sətri. İcazə yoxdursa xəta atır. */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new AuthError("unauthenticated");
  if (!can(user.role, permission)) throw new AuthError("forbidden");
  return user;
}
