"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { shopConfig } from "@/lib/config";

/**
 * Qonaq səbəti — localStorage-də saxlanılır.
 * DİQQƏT: buradakı qiymət yalnız göstərmək üçündür.
 * Yekun qiymət və ehtiyat HƏMİŞƏ serverdə (createOrder action) yenidən yoxlanılır.
 */

export type CartLine = {
  slug: string;
  model: string;
  brandName: string;
  priceQepik: number;
  image: string | null;
  dialColor: string | null;
  caseMaterial: string | null;
  quantity: number;
  /** Son məlum ehtiyat — serverdə yenidən yoxlanılır */
  stock: number;
  trackStock: boolean;
  isDemo: boolean;
};

export type CartItemInput = Omit<CartLine, "quantity">;

type CartState = {
  lines: CartLine[];
  isOpen: boolean;
  lastAddedSlug: string | null;

  open: () => void;
  close: () => void;
  toggle: () => void;

  add: (item: CartItemInput, quantity?: number) => void;
  remove: (slug: string) => void;
  setQuantity: (slug: string, quantity: number) => void;
  clear: () => void;
  /** Serverdən gələn təzə qiymət/ehtiyatla səbəti uyğunlaşdırır */
  reconcile: (
    fresh: { slug: string; priceQepik: number; stock: number; trackStock: boolean }[],
  ) => { priceChanged: boolean; stockAdjusted: boolean; removed: boolean };
};

function maxFor(line: Pick<CartLine, "stock" | "trackStock">): number {
  if (!line.trackStock) return shopConfig.maxQuantityPerLine;
  return Math.max(0, Math.min(line.stock, shopConfig.maxQuantityPerLine));
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      isOpen: false,
      lastAddedSlug: null,

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((s) => ({ isOpen: !s.isOpen })),

      add: (item, quantity = 1) => {
        const lines = [...get().lines];
        const index = lines.findIndex((l) => l.slug === item.slug);
        const limit = maxFor(item);
        if (limit === 0) return;

        if (index >= 0) {
          const next = Math.min(lines[index].quantity + quantity, limit);
          lines[index] = { ...lines[index], ...item, quantity: next };
        } else {
          lines.push({ ...item, quantity: Math.min(quantity, limit) });
        }
        set({ lines, lastAddedSlug: item.slug, isOpen: true });
      },

      remove: (slug) => set((s) => ({ lines: s.lines.filter((l) => l.slug !== slug) })),

      setQuantity: (slug, quantity) =>
        set((s) => ({
          lines: s.lines
            .map((l) =>
              l.slug === slug ? { ...l, quantity: Math.max(0, Math.min(quantity, maxFor(l))) } : l,
            )
            .filter((l) => l.quantity > 0),
        })),

      clear: () => set({ lines: [], lastAddedSlug: null }),

      reconcile: (fresh) => {
        const bySlug = new Map(fresh.map((f) => [f.slug, f]));
        let priceChanged = false;
        let stockAdjusted = false;
        let removed = false;

        const lines: CartLine[] = [];
        for (const line of get().lines) {
          const f = bySlug.get(line.slug);
          if (!f) {
            removed = true;
            continue;
          }
          if (f.priceQepik !== line.priceQepik) priceChanged = true;

          const limit = maxFor({ stock: f.stock, trackStock: f.trackStock });
          if (limit === 0) {
            removed = true;
            continue;
          }
          const quantity = Math.min(line.quantity, limit);
          if (quantity !== line.quantity) stockAdjusted = true;

          lines.push({
            ...line,
            priceQepik: f.priceQepik,
            stock: f.stock,
            trackStock: f.trackStock,
            quantity,
          });
        }

        set({ lines });
        return { priceChanged, stockAdjusted, removed };
      },
    }),
    {
      name: "sg-cart-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ lines: state.lines }),
      version: 1,
    },
  ),
);

/* ------------------------------ seçicilər ------------------------------ */

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.priceQepik * l.quantity, 0);
}

export function deliveryFeeFor(subtotalQepik: number): number {
  if (subtotalQepik <= 0) return 0;
  const { freeDeliveryOverQepik, deliveryFeeQepik } = shopConfig;
  if (freeDeliveryOverQepik > 0 && subtotalQepik >= freeDeliveryOverQepik) return 0;
  return deliveryFeeQepik;
}
