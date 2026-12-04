"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { cartCount, useCart } from "@/store/cart";

/** Səbətdə məhsul qalıbsa, müştəri hesabından sorğunu tamamlaya bilsin. */
export function CartReminder() {
  const lines = useCart((s) => s.lines);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const count = mounted ? cartCount(lines) : 0;
  if (count === 0) return null;

  return (
    <div className="flex flex-col gap-4 border border-gold/60 bg-cream p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-ink">Səbətinizdə {count} məhsul var.</p>
      <ButtonLink href="/cart" variant="gold" size="sm">
        Səbətə keç
      </ButtonLink>
    </div>
  );
}
