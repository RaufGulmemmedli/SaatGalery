/**
 * Kartlarda və məhsul səhifəsində göstərilən aylıq ödəniş.
 * Klient və server üçün ortaq (yan təsirsiz).
 */
import { CREDIT_TERMS, monthlyPlan } from "@/lib/credit";

/** Ən uzun müddət — ən kiçik aylıq ödəniş */
export const LONGEST_TERM = Math.max(...CREDIT_TERMS);

export function monthlyFromQepik(creditPriceQepik: number): number {
  return monthlyPlan(creditPriceQepik, LONGEST_TERM).monthlyQepik;
}
