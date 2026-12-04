import { headers } from "next/headers";

const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:|$)/;

/**
 * Satıcı linklərinin və QR kodların başlanğıcı — admin və satıcı panelində eynidir.
 * `NEXT_PUBLIC_SITE_URL` real domendirsə o, əks halda sorğunun gəldiyi host.
 */
export async function getSiteOrigin(): Promise<string> {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (configured && !LOCAL_HOST.test(configured.replace(/^https?:\/\//, ""))) return configured;

  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host"))?.split(",")[0].trim();
  if (!host) return configured || "http://localhost:3000";
  const proto =
    h.get("x-forwarded-proto")?.split(",")[0].trim() ?? (LOCAL_HOST.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
