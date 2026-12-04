"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CartItemInput } from "@/store/cart";
import { AddToCart } from "./AddToCart";
import { formatAzn } from "@/lib/money";

/**
 * Mobil cihazlarda səhifə sürüşdürüldükdə aşağıda qalan "səbətə at" zolağı.
 */
export function StickyAddToCart({
  item,
  inStock,
}: {
  item: CartItemInput;
  inStock: boolean;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-[70] border-t border-line bg-ivory/95 px-4 py-3 backdrop-blur-md lg:hidden"
        >
          <div className="flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-xs text-muted">{item.brandName}</p>
              <p className="truncate font-sans text-sm tabular-nums text-ink">
                {formatAzn(item.priceQepik)}
              </p>
            </div>
            <AddToCart item={item} inStock={inStock} size="sm" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
