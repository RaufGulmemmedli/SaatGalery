import { createHmac, randomBytes } from "node:crypto";
import { siteConfig } from "@/lib/config";
import { mailConfigured, sendMail } from "@/lib/mailer";

/**
 * E-poçtla şifrə bərpası — YALNIZ server.
 * Token 256 bit təsadüfidir; bazada yalnız HMAC-i saxlanır (baza sızsa belə link
 * düzəldilə bilməz). Link bir dəfə işləyir və 30 dəqiqə etibarlıdır.
 */

export const RESET_TTL_MS = 30 * 60 * 1000;
export const RESET_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function newResetToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashResetToken(token: string): string {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(`reset:${token}`)
    .digest("hex");
}

const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/;

/**
 * Məktubdakı linkin başlanğıcı. Sorğunun `Host` başlığı İSTİFADƏ OLUNMUR: kənar
 * adam başlığı dəyişib başqasının məktubuna öz saytının linkini yazdıra bilməsin.
 */
export function resetOrigin(): string | null {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  const isProd = process.env.NODE_ENV === "production";

  if (configured.startsWith("https://") && !LOCAL.test(configured)) return configured;

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (isProd) return vercel ? `https://${vercel}` : null;

  return configured || "http://localhost:3000";
}

/** Keçid yalnız həm məktub göndərmək, həm də düzgün link yazmaq mümkündürsə görünür */
export function resetAvailable(): boolean {
  return mailConfigured() && resetOrigin() !== null;
}

export async function sendResetEmail(to: string, link: string): Promise<void> {
  const minutes = RESET_TTL_MS / 60_000;
  const text = [
    "Salam,",
    "",
    `${siteConfig.name} panelində şifrənizi bərpa etmək üçün sorğu göndərilib.`,
    `Yeni şifrə təyin etmək üçün bu keçiddən istifadə edin (${minutes} dəqiqə etibarlıdır, yalnız bir dəfə işləyir):`,
    "",
    link,
    "",
    "Bu sorğunu siz göndərməmisinizsə, məktubu silin — şifrəniz dəyişməyəcək.",
  ].join("\n");

  // Loqo saytdan yüklənir (məktubda şəkil yalnız tam ünvanla görünür). Link yalnız düymədədir;
  // düz mətn variantında (HTML göstərməyən poçt proqramları üçün) isə ünvan yazılır.
  const logo = `${new URL(link).origin}/brand/saat-gallery.png`;
  const html = `<div style="max-width:520px;margin:0 auto;padding:28px 20px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#222">
<p style="margin:0 0 28px;text-align:center"><img src="${logo}" alt="${siteConfig.name}" width="180" style="display:inline-block;width:180px;max-width:100%;height:auto;border:0"></p>
<p style="margin:0 0 14px">Salam,</p>
<p style="margin:0 0 24px">${siteConfig.name} panelində şifrənizi bərpa etmək üçün sorğu göndərilib. Yeni şifrə təyin etmək üçün aşağıdakı düyməyə basın (${minutes} dəqiqə etibarlıdır, yalnız bir dəfə işləyir).</p>
<p style="margin:0 0 28px"><a href="${link}" style="display:inline-block;background:#1c1a17;color:#ffffff;padding:13px 26px;text-decoration:none">Şifrəni bərpa et</a></p>
<p style="margin:0;font-size:13px;color:#666">Bu sorğunu siz göndərməmisinizsə, məktubu silin — şifrəniz dəyişməyəcək.</p>
</div>`;

  await sendMail({ to, subject: `${siteConfig.name} — şifrənin bərpası`, text, html });
}
