/** Giriş/qeydiyyat `?next=` parametri — yalnız saytın öz yolları qəbul olunur. */

export const ACCOUNT_PATH = "/account";

export function safeNextPath(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 500) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  // Brauzerlər "\" işarəsini "/" kimi oxuyur, tab/yeni sətri isə silir.
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return null;
  // Giriş səhifəsinə qayıtmaq dövr yaradar.
  if (/^\/(login|register)(?=$|[/?#])/.test(raw)) return null;
  return raw;
}

export function authHref(page: "/login" | "/register", next: string | null): string {
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}
