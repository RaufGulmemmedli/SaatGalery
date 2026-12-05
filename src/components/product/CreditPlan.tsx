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

/** Nağd və ya 6 / 12 ay üzrə kredit; sətir seçimi səbətə yazılır */
export function CreditPlan({
  priceQepik,
  creditPriceQepik,
}: {
  priceQepik: number;
  creditPriceQepik: number;
}) {
  const term = useSelectedTerm();
  const payment = useCart((s) => s.payment);
  const setTerm = useCart((s) => s.setTerm);
  const setPayment = useCart((s) => s.setPayment);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const cash = mounted && payment === "CASH";

  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 font-sans text-sm font-medium text-ink">
        Ödəniş üsulunu seçin
      </legend>

      <div className="flex flex-col border border-line bg-cream">
        <label
          className={cn(
            "flex min-h-14 cursor-pointer items-center gap-3 border-b border-line px-4 py-2.5 transition-colors",
            cash ? "bg-gold-soft/35" : "hover:bg-sand/60",
          )}
        >
          <input
            type="radio"
            name="payment-plan"
            value="cash"
            checked={cash}
            onChange={() => setPayment("CASH")}
            className="size-5 shrink-0 accent-gold-deep"
          />
          <span className="font-sans text-sm text-ink">Nağd</span>
          <span
            className={cn(
              "ml-auto font-sans text-[0.9375rem] tabular-nums text-ink",
              cash && "font-semibold",
            )}
          >
            {formatAzn(priceQepik)}
          </span>
        </label>

        {CREDIT_TERMS.map((months) => {
          const plan = monthlyPlan(creditPriceQepik, months);
          const active = !cash && term === months;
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
                name="payment-plan"
                value={months}
                checked={active}
                onChange={() => {
                  setPayment("CREDIT");
                  setTerm(months);
                }}
                className="size-5 shrink-0 accent-gold-deep"
              />
              <span className="font-sans text-sm text-ink">Kredit, {months} ay</span>
              <span className="ml-auto text-right">
                <span
                  className={cn(
                    "block font-sans text-[0.9375rem] tabular-nums text-ink",
                    active && "font-semibold",
                  )}
                >
                  ayda {formatAzn(plan.monthlyQepik)}
                </span>
                {plan.lastQepik !== plan.monthlyQepik && (
                  <span className="block font-sans text-[0.75rem] tabular-nums text-muted">
                    sonuncu ay {formatAzn(plan.lastQepik)}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      <p className="mt-2.5 font-sans text-xs leading-relaxed text-muted">
        Kredit qiyməti bütün müddətlərdə eynidir və aylara bərabər bölünür. Seçiminiz səbətdəki
        bütün saatlara tətbiq olunur.
      </p>
    </fieldset>
  );
}
