/** Giriş/qeydiyyat `?next=` parametri — yalnız saytın öz yolları qəbul olunur. */

export const ACCOUNT_PATH = "/account";

/**
 * Saytın daxili yolunu normallaşdırır; şübhəli dəyərdə `null`. "/..//evil" kimi
 * yazılış nöqtələr açıldıqdan SONRA "//evil" olur, ona görə nəticə yoxlanılır.
 */
export function internalPath(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 500) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  // Brauzerlər "\" işarəsini "/" kimi oxuyur, tab/yeni sətri isə silir.
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return null;
  const base = "http://local.invalid";
  const url = new URL(raw, base);
  if (url.origin !== base || url.pathname.startsWith("//")) return null;
  return url.pathname + url.search + url.hash;
}

export function safeNextPath(raw: unknown): string | null {
  const path = internalPath(raw);
  // Giriş səhifəsinə qayıtmaq dövr yaradar.
  if (!path || /^\/(login|register)(?=$|[/?#])/.test(path)) return null;
  return path;
}

export function authHref(page: "/login" | "/register", next: string | null): string {
  return next ? `${page}?next=${encodeURIComponent(next)}` : page;
}
