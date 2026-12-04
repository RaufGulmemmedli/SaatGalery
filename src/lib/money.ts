/**
 * Pul hesablamaları — HƏR ŞEY QƏPİK (tam ədəd) ilə.
 * Float yuvarlaqlaşma xətası olmasın deyə heç yerdə ondalıq saxlanmır.
 */

export const QEPIK_IN_AZN = 100;

export function aznToQepik(azn: number): number {
  return Math.round(azn * QEPIK_IN_AZN);
}

export function qepikToAzn(qepik: number): number {
  return qepik / QEPIK_IN_AZN;
}

/**
 * 1250000 -> "12 500 ₼"
 * 1250050 -> "12 500,50 ₼"
 */
export function formatAzn(qepik: number | null | undefined): string {
  if (qepik === null || qepik === undefined) return "—";
  const azn = qepikToAzn(qepik);
  const hasFraction = qepik % QEPIK_IN_AZN !== 0;
  const formatted = new Intl.NumberFormat("az-AZ", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(azn);
  return `${formatted} ₼`;
}

/** Strukturlaşdırılmış data (schema.org) üçün "12500.00" */
export function qepikToSchemaPrice(qepik: number): string {
  return (qepik / QEPIK_IN_AZN).toFixed(2);
}

/** "12 500,50" və ya "12500.50" formalı inputu qəpiyə çevirir */
export function parseAznInput(input: string): number | null {
  const cleaned = input
    .replace(/\s| /g, "")
    .replace(/₼/g, "")
    .replace(/,/g, ".");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return aznToQepik(n);
}

/** Endirim faizi: 0..100 arası tam ədəd, yoxdursa null */
export function discountPercent(
  priceQepik: number,
  oldPriceQepik: number | null | undefined,
): number | null {
  if (!oldPriceQepik || oldPriceQepik <= priceQepik) return null;
  return Math.round(((oldPriceQepik - priceQepik) / oldPriceQepik) * 100);
}
