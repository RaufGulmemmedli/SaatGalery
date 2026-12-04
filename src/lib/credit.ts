/**
 * Kredit məntiqi — klient və server üçün ortaq (yan təsirsiz).
 * Bütün məbləğlər qəpiklədir.
 */
import type { ContactRelation, CreditRequestStatus } from "@prisma/client";

export const CREDIT_TERMS = [6, 12, 15, 18] as const;
export type CreditTerm = (typeof CREDIT_TERMS)[number];
export const DEFAULT_TERM: CreditTerm = 12;

export function isCreditTerm(n: number): n is CreditTerm {
  return (CREDIT_TERMS as readonly number[]).includes(n);
}

/** Endirim faizlə deyil, məbləğlə çıxılır. */
export function applyDiscount(baseQepik: number, discountQepik: number): number {
  return Math.max(0, baseQepik - Math.max(0, discountQepik));
}

/** Aylara bərabər bölgü; qəpik qalığı sonuncu aya əlavə olunur. */
export function monthlyPlan(totalQepik: number, months: number) {
  const monthlyQepik = Math.floor(totalQepik / months);
  return { months, monthlyQepik, lastQepik: totalQepik - monthlyQepik * (months - 1) };
}

export const REQUEST_STATUSES = [
  "NEW",
  "CONTACTED",
  "REVIEWING",
  "APPROVED",
  "COMPLETED",
  "REJECTED",
  "CANCELLED",
] as const satisfies readonly CreditRequestStatus[];

export const STATUS_LABELS: Record<CreditRequestStatus, string> = {
  NEW: "Yeni",
  CONTACTED: "Əlaqə saxlanıldı",
  REVIEWING: "Yoxlanılır",
  APPROVED: "Təsdiqləndi",
  COMPLETED: "Rəsmiləşdirildi",
  REJECTED: "Rədd edildi",
  CANCELLED: "Ləğv edildi",
};

/** Bu statuslar üçün səbəb mütləqdir */
export const STATUSES_NEEDING_REASON: readonly CreditRequestStatus[] = ["REJECTED", "CANCELLED"];

export const CONTACT_RELATIONS = [
  "FATHER",
  "MOTHER",
  "BROTHER",
  "SISTER",
  "SPOUSE",
  "CHILD",
  "MATERNAL_UNCLE",
  "PATERNAL_UNCLE",
  "MATERNAL_AUNT",
  "PATERNAL_AUNT",
  "RELATIVE",
  "FRIEND",
  "COLLEAGUE",
  "NEIGHBOR",
  "OTHER",
] as const satisfies readonly ContactRelation[];

export const RELATION_LABELS: Record<ContactRelation, string> = {
  FATHER: "Ata",
  MOTHER: "Ana",
  BROTHER: "Qardaş",
  SISTER: "Bacı",
  SPOUSE: "Həyat yoldaşı",
  CHILD: "Övlad",
  MATERNAL_UNCLE: "Dayı",
  PATERNAL_UNCLE: "Əmi",
  MATERNAL_AUNT: "Xala",
  PATERNAL_AUNT: "Bibi",
  RELATIVE: "Digər qohum",
  FRIEND: "Dost",
  COLLEAGUE: "İş yoldaşı",
  NEIGHBOR: "Qonşu",
  OTHER: "Digər",
};

/** KS-20261204-48213 — tarix Bakı vaxtı ilədir (UTC+4, yay vaxtı yoxdur) */
export function generateRequestNo(): string {
  const ymd = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  return `KS-${ymd}-${Math.floor(10000 + Math.random() * 90000)}`;
}
