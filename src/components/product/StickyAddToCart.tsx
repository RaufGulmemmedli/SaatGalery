"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CartItemInput } from "@/store/cart";
import { AddToCart } from "./AddToCart";
import { useSelectedTerm } from "./CreditPlan";
import { monthlyPlan } from "@/lib/credit";
import { formatAzn } from "@/lib/money";

/**
 * Mobil cihazlarda səhifə sürüşdürüldükdə aşağıda qalan "səbətə əlavə et" zolağı.
 */
export function StickyAddToCart({
  item,
  inStock,
}: {
  item: CartItemInput;
  inStock: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const term = useSelectedTerm();

  useEffect(() => {
    const onScroll = () => {
      // Səhifənin sonunda gizlənir ki, footer linklərini örtməsin.
      const nearBottom =
        window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 160;
      setVisible(window.scrollY > 520 && !nearBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!inStock) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-[70] border-t border-line bg-ivory/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-sm tabular-nums text-ink">
                {formatAzn(item.priceQepik)} <span className="text-xs text-muted">nağd</span>
              </p>
              <p className="truncate font-sans text-xs tabular-nums text-gold-deep">
                {term} ay: ayda {formatAzn(monthlyPlan(item.creditPriceQepik, term).monthlyQepik)}
              </p>
            </div>
            <AddToCart item={item} inStock={inStock} size="sm" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
