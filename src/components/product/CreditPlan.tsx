"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/store/cart";
import { CREDIT_TERMS, DEFAULT_TERM, monthlyPlan, type CreditTerm } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Seçilmiş kredit müddəti. localStorage oxunana qədər server ilə eyni
 * (standart) dəyər qaytarılır ki, hydration uyğunsuzluğu olmasın.
 */
export function useSelectedTerm(): CreditTerm {
  const term = useCart((s) => s.termMonths);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && CREDIT_TERMS.includes(term) ? term : DEFAULT_TERM;
}

/** 6 / 12 / 15 / 18 ay üzrə aylıq ödəniş cədvəli; sətir seçimi səbətə yazılır */
export function CreditPlan({ creditPriceQepik }: { creditPriceQepik: number }) {
  const selected = useSelectedTerm();
  const setTerm = useCart((s) => s.setTerm);

  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-sans text-sm font-medium text-ink">
        Aylıq ödəniş — müddəti seçin
      </legend>

      <div className="flex flex-col border border-line bg-cream">
        {CREDIT_TERMS.map((months) => {
          const plan = monthlyPlan(creditPriceQepik, months);
          const active = selected === months;
          return (
            <label
              key={months}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 border-b border-line px-4 py-2.5 transition-colors last:border-b-0",
                active ? "bg-gold-soft/35" : "hover:bg-sand/60",
              )}
            >
              <input
                type="radio"
                name="credit-term"
                value={months}
                checked={active}
                onChange={() => setTerm(months)}
                className="size-5 shrink-0 accent-gold-deep"
              />
              <span className="font-sans text-sm text-ink">{months} ay</span>
              <span className="ml-auto text-right">
                <span
                  className={cn(
                    "block font-sans text-[15px] tabular-nums text-ink",
                    active && "font-semibold",
                  )}
                >
                  ayda {formatAzn(plan.monthlyQepik)}
                </span>
                {plan.lastQepik !== plan.monthlyQepik && (
                  <span className="block font-sans text-[11px] tabular-nums text-muted">
                    sonuncu ay {formatAzn(plan.lastQepik)}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      <p className="mt-2.5 font-sans text-xs leading-relaxed text-muted">
        Kredit qiyməti bütün müddətlərdə eynidir və aylara bərabər bölünür. Seçdiyiniz müddət
        səbətdəki bütün saatlara tətbiq olunur.
      </p>
    </fieldset>
  );
}
