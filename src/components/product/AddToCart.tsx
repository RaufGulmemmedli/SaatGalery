"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart, type CartItemInput } from "@/store/cart";
import { Button, buttonClass } from "@/components/ui/Button";
import { maxOrderQuantity } from "@/lib/catalog/stock";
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
  onAdded?: () => void;
};

export function AddToCart({
  item,
  inStock,
  withQuantity = false,
  className,
  size = "md",
  variant = "primary",
  full = false,
  onAdded,
}: Props) {
  const add = useCart((s) => s.add);
  const [quantity, setQuantity] = useState(1);
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const limit = maxOrderQuantity(item);

  function handleAdd() {
    if (!inStock) return;
    const { lines, open } = useCart.getState();
    const inCart = lines.find((l) => l.slug === item.slug)?.quantity ?? 0;

    // Say artıq maksimumdadırsa heç nə əlavə olunmur — sadəcə səbət açılır.
    if (inCart >= limit) {
      open();
    } else {
      add(item, quantity);
      setDone(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1800);
    }
    onAdded?.();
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
      {withQuantity && limit > 1 && (
        <div
          className={cn("flex items-center border border-line bg-cream", size === "lg" ? "h-14" : "h-12")}
          role="group"
          aria-label={t.product.quantity}
        >
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={quantity <= 1}
            aria-label="Sayı azalt"
            className="flex h-full w-11 items-center justify-center text-muted transition-colors hover:text-gold-deep disabled:opacity-30"
          >
            <Minus size={14} strokeWidth={1.5} />
          </button>
          <span className="w-8 text-center font-sans text-sm tabular-nums" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(limit, q + 1))}
            disabled={quantity >= limit}
            aria-label="Sayı artır"
            className="flex h-full w-11 items-center justify-center text-muted transition-colors hover:text-gold-deep disabled:opacity-30"
          >
            <Plus size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        className={buttonClass(variant, size, cn(full && "flex-1", full && size !== "lg" && "min-h-12"))}
      >
        {done ? <Check size={15} strokeWidth={1.6} /> : <ShoppingBag size={15} strokeWidth={1.4} />}
        <span aria-live="polite">{done ? "Əlavə edildi" : "Səbətə əlavə et"}</span>
      </button>
    </div>
  );
}
