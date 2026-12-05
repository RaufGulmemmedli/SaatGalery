/** Satıcı link kodu (klient və server üçün ortaq) */
export const SELLER_CODE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/;

/** Satıcı linki ilə gəldiyini yadda saxlayan cookie. Dəyər: `{code}~{klik vaxtı, ms}`. */
export const REF_COOKIE = "sg_ref";
export const REF_TTL_SECONDS = 60 * 60 * 24 * 30;

/** `~` link kodunda ola bilməz, ona görə ayırıcı kimi təhlükəsizdir */
export function refCookieValue(code: string, clickedAt: number = Date.now()): string {
  return `${code}~${clickedAt}`;
}
