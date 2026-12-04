"use client";

import { Minus, Plus } from "lucide-react";
import { useCart, type CartLine } from "@/store/cart";
import { shopConfig } from "@/lib/config";

export function QuantityStepper({ line }: { line: CartLine }) {
  const setQuantity = useCart((s) => s.setQuantity);
  const limit = line.trackStock
    ? Math.min(line.stock, shopConfig.maxQuantityPerLine)
    : shopConfig.maxQuantityPerLine;

  return (
    <div className="flex h-10 items-center border border-line">
      <button
        type="button"
        onClick={() => setQuantity(line.slug, line.quantity - 1)}
        // 1-dən azaltmaq məhsulu silərdi — silmək üçün ayrıca düymə var
        disabled={line.quantity <= 1}
        aria-label={`Sayı azalt: ${line.model}`}
        className="flex h-full w-10 items-center justify-center text-muted hover:text-gold-deep disabled:opacity-30"
      >
        <Minus size={13} strokeWidth={1.5} />
      </button>
      <span className="w-7 text-center font-sans text-sm tabular-nums" aria-live="polite">
        {line.quantity}
      </span>
      <button
        type="button"
        onClick={() => setQuantity(line.slug, line.quantity + 1)}
        disabled={line.quantity >= limit}
        aria-label={`Sayı artır: ${line.model}`}
        className="flex h-full w-10 items-center justify-center text-muted hover:text-gold-deep disabled:opacity-30"
      >
        <Plus size={13} strokeWidth={1.5} />
      </button>
    </div>
  );
}
