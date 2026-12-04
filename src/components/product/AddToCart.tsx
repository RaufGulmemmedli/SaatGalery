"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart, type CartItemInput } from "@/store/cart";
import { Button, buttonClass } from "@/components/ui/Button";
import { shopConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Props = {
  item: CartItemInput;
  inStock: boolean;
  withQuantity?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "outline" | "gold";
  full?: boolean;
};

export function AddToCart({
  item,
  inStock,
  withQuantity = false,
  className,
  size = "md",
  variant = "primary",
  full = false,
}: Props) {
  const add = useCart((s) => s.add);
  const [quantity, setQuantity] = useState(1);
  const [done, setDone] = useState(false);

  const limit = item.trackStock
    ? Math.min(item.stock, shopConfig.maxQuantityPerLine)
    : shopConfig.maxQuantityPerLine;

  function handleAdd() {
    if (!inStock) return;
    add(item, quantity);
    setDone(true);
    window.setTimeout(() => setDone(false), 1800);
  }

  if (!inStock) {
    return (
      <Button variant="outline" size={size} disabled className={cn(full && "w-full", className)}>
        {t.product.outOfStock}
      </Button>
    );
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-3", full && "w-full", className)}>
      {withQuantity && (
        <div className="flex h-11 items-center border border-line">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            aria-label="Sayı azalt"
            className="flex h-full w-10 items-center justify-center text-muted transition-colors hover:text-gold-deep disabled:opacity-30"
          >
            <Minus size={14} strokeWidth={1.5} />
          </button>
          <span
            className="w-10 text-center font-sans text-sm tabular-nums"
            aria-live="polite"
            aria-label={t.product.quantity}
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(limit, q + 1))}
            disabled={quantity >= limit}
            aria-label="Sayı artır"
            className="flex h-full w-10 items-center justify-center text-muted transition-colors hover:text-gold-deep disabled:opacity-30"
          >
            <Plus size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        className={cn(buttonClass(variant, size), full && "flex-1")}
      >
        {done ? <Check size={15} strokeWidth={1.6} /> : <ShoppingBag size={15} strokeWidth={1.4} />}
        {done ? t.product.added : t.product.addToCart}
      </button>
    </div>
  );
}
