/**
 * Admin panelində yazılan AZN məbləğləri üçün ortaq qaydalar.
 * Məhsul forması, sürətli endirim, server action və CSV idxalı eyni funksiyadan
 * istifadə edir ki, brauzerdə görünən rəqəm bazaya yazılanla eyni olsun.
 */

/** 10 000 000 ₼ — Int sütununun daşmasının qarşısını alır */
export const MAX_PRICE_QEPIK = 1_000_000_000;

export const PRICE_FORMAT_MESSAGE = "Məbləği belə yazın: 1250 və ya 1250,50";

/**
 * "1250", "1 250,50", "1.250,50", "1,250.50" → qəpik.
 * "1.250" kimi ikimənalı yazılış (min iki yüz əlli? bir tam iyirmi beş?) qəbul
 * edilmir — səhv qiymət saxlamaqdansa admin yenidən yazsın.
 */
export function parsePriceInput(raw: string): number | null {
  let s = raw.replace(/[\s₼]/g, "");
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) s = s.replace(/\./g, "");
  else if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) s = s.replace(/,/g, "");
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
  const qepik = Math.round(Number(s.replace(",", ".")) * 100);
  return qepik <= MAX_PRICE_QEPIK ? qepik : null;
}

/** Boş sahə "endirim yoxdur" deməkdir; yanlış yazılış isə null */
export function parseDiscountInput(raw: string): number | null {
  return raw.trim() === "" ? 0 : parsePriceInput(raw);
}

/** 125050 → "1250,50" (input-un başlanğıc dəyəri) */
export function qepikToInput(qepik: number): string {
  return (qepik / 100).toFixed(qepik % 100 === 0 ? 0 : 2).replace(".", ",");
}

/**
 * Şəkil ünvanı: yalnız öz saxlancımız və ya saytın öz qovluqları. Kənar saytların
 * linki qəbul edilmir — `next.config.ts`-dəki şəkil ayarları ilə eyni siyahıdır.
 */
export function isSafeImageUrl(url: string): boolean {
  if (url.includes("..") || url.includes("\\")) return false;
  const storage = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (storage && url.startsWith(`${storage}/storage/v1/object/public/`)) return true;
  return url.startsWith("/uploads/") || url.startsWith("/brand/");
}
