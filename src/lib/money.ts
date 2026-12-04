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
 *
 * Intl istifadə olunmur: Node və brauzer az-AZ-ni fərqli formatlaya bilir
 * (hydration xətası yaranır).
 */
export function formatAzn(qepik: number | null | undefined): string {
  if (qepik === null || qepik === undefined) return "—";
  const abs = Math.abs(Math.round(qepik));
  const whole = String(Math.floor(abs / QEPIK_IN_AZN)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  const rest = abs % QEPIK_IN_AZN;
  const fraction = rest ? "," + String(rest).padStart(2, "0") : "";
  return `${qepik < 0 ? "-" : ""}${whole}${fraction} ₼`;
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
