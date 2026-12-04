import { toBakuInputValue } from "@/components/requests/format";

/** Bakı təqvim günü — `SellerVisit.day` (`@db.Date`) üçün UTC gecə yarısı kimi */
export function bakuDay(now: Date = new Date()): Date {
  return new Date(`${toBakuInputValue(now).slice(0, 10)}T00:00:00.000Z`);
}
