"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { syncCart } from "@/components/cart/sync-cart";

/**
 * Səbəti serverlə uyğunlaşdırır: qiymət dəyişibsə yeniləyir, ehtiyatı aşan
 * sayları azaldır, satışdan çıxmış məhsulları çıxarır. İlk yüklənmədə, sonra isə
 * səbət və rəsmiləşdirmə səhifələrinə hər keçiddə işləyir.
 */
export function CartSync() {
  const pathname = usePathname();
  const trigger = pathname === "/cart" || pathname === "/checkout" ? pathname : "";
  const ran = useRef(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!trigger && ran.current) return;
    ran.current = true;
    void syncCart().then((message) => {
      if (message) setNotice(message);
    });
  }, [trigger]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  if (!notice) return null;

  return (
    <div
      role="status"
      // Yuxarıda və kliklərə mane olmadan: aşağıdakı əsas düymələrin üstünü örtməsin
      className="pointer-events-none fixed inset-x-4 top-20 z-[120] mx-auto w-fit max-w-[calc(100%-2rem)] border border-gold/40 bg-cream px-5 py-3 text-center font-sans text-xs leading-relaxed tracking-wide text-gold-deep shadow-lg"
    >
      {notice}
    </div>
  );
}
