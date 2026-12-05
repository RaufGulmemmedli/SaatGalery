"use client";

import { useId } from "react";
import { cartCreditTotal, cartSubtotal, useCart, type CartLine } from "@/store/cart";
import { CREDIT_TERMS, DEFAULT_TERM, isCreditTerm, monthlyPlan, type CreditTerm } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";

/** localStorage-dəki köhnə/səhv dəyər olarsa standart müddət götürülür */
export function useCartTerm(): CreditTerm {
  const term = useCart((s) => s.termMonths);
  return isCreditTerm(term) ? term : DEFAULT_TERM;
}

/** Kredit müddəti seçimi — hər variantın aylıq ödənişi ilə */
export function TermPicker({ lines, className }: { lines: CartLine[]; className?: string }) {
  const term = useCartTerm();
  const setTerm = useCart((s) => s.setTerm);
  const name = useId();
  const total = cartCreditTotal(lines);

  return (
    <fieldset className={className}>
      <legend className="mb-2 font-sans text-[0.75rem] uppercase tracking-[0.16em] text-muted">
        Kredit müddəti
      </legend>
      <div className="grid grid-cols-2 gap-1.5">
        {CREDIT_TERMS.map((months) => (
          <label
            key={months}
            className={cn(
              "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 border px-1 py-2 text-center font-sans transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold-deep",
              term === months ? "border-ink bg-ink text-ivory" : "border-line text-ink hover:border-gold",
            )}
          >
            <input
              type="radio"
              name={name}
              value={months}
              checked={term === months}
              onChange={() => setTerm(months)}
              className="sr-only"
            />
            <span className="text-sm font-medium">{months} ay</span>
            <span
              className={cn(
                "text-[0.6875rem] leading-tight tabular-nums",
                term === months ? "text-ivory/80" : "text-muted",
              )}
            >
              {formatAzn(monthlyPlan(total, months).monthlyQepik)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Nağd yekun, kredit yekunu və seçilmiş müddət üzrə aylıq ödəniş */
export function CartTotals({ lines, className }: { lines: CartLine[]; className?: string }) {
  const term = useCartTerm();
  const credit = cartCreditTotal(lines);
  const plan = monthlyPlan(credit, term);

  return (
    <dl className={cn("flex flex-col gap-2 font-sans text-sm", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted">Nağd yekun</dt>
        <dd className="tabular-nums text-ink">{formatAzn(cartSubtotal(lines))}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-muted">Kredit yekunu</dt>
        <dd className="tabular-nums text-ink">{formatAzn(credit)}</dd>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-3">
        <dt className="text-ink">Aylıq ödəniş ({term} ay)</dt>
        <dd className="text-lg font-medium tabular-nums text-gold-deep">
          {formatAzn(plan.monthlyQepik)}
        </dd>
      </div>
      {plan.lastQepik !== plan.monthlyQepik && (
        <div className="text-right text-[0.75rem] text-muted">
          Sonuncu ay: {formatAzn(plan.lastQepik)}
        </div>
      )}
    </dl>
  );
}
