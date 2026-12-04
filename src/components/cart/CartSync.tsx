"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/store/cart";
import { fetchFreshCartLines } from "@/server/actions/storefront";
import { t } from "@/lib/i18n";

/**
 * Səbəti serverlə uyğunlaşdırır: qiymət dəyişibsə yeniləyir, ehtiyatı aşan
 * sayları azaldır, satışdan çıxmış məhsulları çıxarır.
 * localStorage-dəki köhnə qiymətlə sifariş verilməsinin qarşısını alır.
 */
export function CartSync() {
  const reconcile = useCart((s) => s.reconcile);
  const done = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    const slugs = useCart.getState().lines.map((l) => l.slug);
    if (!slugs.length) return;

    let cancelled = false;
    (async () => {
      const fresh = await fetchFreshCartLines(slugs);
      if (cancelled || fresh.length === 0) return;

      const result = reconcile(fresh);
      if (result.removed) setNotice(t.cart.removedUnavailable);
      else if (result.stockAdjusted) setNotice(t.cart.stockAdjusted);
      else if (result.priceChanged) setNotice(t.cart.priceChanged);
    })();

    return () => {
      cancelled = true;
    };
  }, [reconcile]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  if (!notice) return null;

  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 z-[120] -translate-x-1/2 border border-gold/40 bg-cream px-5 py-3 font-sans text-xs tracking-wide text-gold-deep shadow-lg"
    >
      {notice}
    </div>
  );
}
