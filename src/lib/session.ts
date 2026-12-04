import { SignJWT, jwtVerify } from "jose";
import type { AdminRole } from "@prisma/client";

/**
 * Edge-uyğun sessiya imzalama/yoxlama (yalnız `jose`).
 * `next/headers` burada İSTİFADƏ EDİLMİR ki, middleware-dən də çağırıla bilsin.
 */

export const SESSION_COOKIE = "sg_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 saat

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
};

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "AUTH_SECRET təyin edilməyib və ya 32 simvoldan qısadır. .env faylını yoxlayın.",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("saat-gallery")
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: "saat-gallery" });
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      fullName: typeof payload.fullName === "string" ? payload.fullName : payload.email,
      role: payload.role as AdminRole,
    };
  } catch {
    return null;
  }
}
