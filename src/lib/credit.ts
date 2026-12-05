/**
 * Kredit məntiqi — klient və server üçün ortaq (yan təsirsiz).
 * Bütün məbləğlər qəpiklədir.
 */
import type { ContactRelation, CreditRequestStatus, PaymentType } from "@prisma/client";

export const CREDIT_TERMS = [6, 12] as const;
export type CreditTerm = (typeof CREDIT_TERMS)[number];
export const DEFAULT_TERM: CreditTerm = 12;

export function isCreditTerm(n: number): n is CreditTerm {
  return (CREDIT_TERMS as readonly number[]).includes(n);
}

export const PAYMENT_TYPES = ["CREDIT", "CASH"] as const satisfies readonly PaymentType[];

export const PAYMENT_LABELS: Record<PaymentType, string> = { CREDIT: "Kredit", CASH: "Nağd" };

/** Endirim faizlə deyil, məbləğlə çıxılır. */
export function applyDiscount(baseQepik: number, discountQepik: number): number {
  return Math.max(0, baseQepik - Math.max(0, discountQepik));
}

/** Aylara bərabər bölgü; qəpik qalığı sonuncu aya əlavə olunur. */
export function monthlyPlan(totalQepik: number, months: number) {
  const monthlyQepik = Math.floor(totalQepik / months);
  return { months, monthlyQepik, lastQepik: totalQepik - monthlyQepik * (months - 1) };
}

/** Kredit cədvəli; nağd sifarişdə müddət və aylıq ödəniş yoxdur */
export function creditSchedule(r: {
  paymentType: PaymentType;
  termMonths: number | null;
  creditTotalQepik: number;
}) {
  if (r.paymentType === "CASH" || r.termMonths === null) return null;
  return monthlyPlan(r.creditTotalQepik, r.termMonths);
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

/** Uğurlu gedişatın addımları (rədd/ləğv bu sıraya daxil deyil) */
export const STATUS_FLOW: readonly CreditRequestStatus[] = [
  "NEW",
  "CONTACTED",
  "REVIEWING",
  "APPROVED",
  "COMPLETED",
];

/** Müştəriyə göstərilən izah */
export function statusHint(status: CreditRequestStatus, paymentType: PaymentType): string {
  if (status === "COMPLETED" && paymentType === "CASH") return "Sifariş rəsmiləşdirildi.";
  return {
    NEW: "Sorğunuz qəbul edildi. Sizinlə telefonla əlaqə saxlanılacaq.",
    CONTACTED: "Sizinlə əlaqə saxlanılıb.",
    REVIEWING: "Sorğunuz yoxlanılır.",
    APPROVED: "Sorğunuz təsdiqləndi. Rəsmiləşdirmə üçün sizinlə əlaqə saxlanılacaq.",
    COMPLETED: "Kredit rəsmiləşdirildi.",
    REJECTED: "Sorğunuz rədd edildi.",
    CANCELLED: "Sorğu ləğv edildi.",
  }[status];
}

export const TRACK_TOKEN_PATTERN = /^[0-9a-f]{32}$/;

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
