import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { AdminRole } from "@prisma/client";

/**
 * Edge-uyğun sessiya imzalama/yoxlama (yalnız `jose`).
 * Üç ayrı sessiya növü var; hər birinin öz cookie-si və JWT `audience`-i var ki,
 * müştəri tokeni heç vaxt admin/satıcı tokeni kimi qəbul olunmasın.
 */

export const SESSION_COOKIE = "sg_admin";
export const SELLER_COOKIE = "sg_seller";
export const CUSTOMER_COOKIE = "sg_customer";

export const SESSION_TTL_SECONDS = 60 * 60 * 8;
export const SELLER_TTL_SECONDS = 60 * 60 * 12;
export const CUSTOMER_TTL_SECONDS = 60 * 60 * 24 * 30;

/** `pv` — şifrə dəyişəndə köhnə sessiyaların ləğvi üçün hash-in sonu */
export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  pv?: string;
};
export type SellerSession = { id: string; email: string; fullName: string; pv: string };
export type CustomerSession = { id: string; phone: string; fullName: string; pv: string };

type Audience = "admin" | "seller" | "customer";

export function passwordVersion(passwordHash: string): string {
  return passwordHash.slice(-10);
}

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET təyin edilməyib və ya 32 simvoldan qısadır. .env faylını yoxlayın.",
    );
  }
  return new TextEncoder().encode(secret);
}

function sign(payload: JWTPayload, sub: string, aud: Audience, ttl: number): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setIssuer("saat-gallery")
    .setAudience(aud)
    .setExpirationTime(`${ttl}s`)
    .sign(getSecret());
}

async function verify(token: string, aud: Audience): Promise<(JWTPayload & { sub: string }) | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      issuer: "saat-gallery",
      audience: aud,
      algorithms: ["HS256"],
    });
    return payload.sub ? (payload as JWTPayload & { sub: string }) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

export function signSessionToken(u: SessionUser): Promise<string> {
  return sign(
    { email: u.email, fullName: u.fullName, role: u.role, pv: u.pv },
    u.id,
    "admin",
    SESSION_TTL_SECONDS,
  );
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  const p = await verify(token, "admin");
  if (!p || !str(p.email) || !str(p.role)) return null;
  return {
    id: p.sub,
    email: str(p.email),
    fullName: str(p.fullName) || str(p.email),
    role: p.role as AdminRole,
    pv: str(p.pv),
  };
}

export function signSellerToken(u: SellerSession): Promise<string> {
  return sign(
    { email: u.email, fullName: u.fullName, pv: u.pv },
    u.id,
    "seller",
    SELLER_TTL_SECONDS,
  );
}

export async function verifySellerToken(token: string): Promise<SellerSession | null> {
  const p = await verify(token, "seller");
  if (!p) return null;
  return { id: p.sub, email: str(p.email), fullName: str(p.fullName), pv: str(p.pv) };
}

export function signCustomerToken(u: CustomerSession): Promise<string> {
  return sign(
    { phone: u.phone, fullName: u.fullName, pv: u.pv },
    u.id,
    "customer",
    CUSTOMER_TTL_SECONDS,
  );
}

export async function verifyCustomerToken(token: string): Promise<CustomerSession | null> {
  const p = await verify(token, "customer");
  if (!p) return null;
  return { id: p.sub, phone: str(p.phone), fullName: str(p.fullName), pv: str(p.pv) };
}
