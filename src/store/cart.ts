"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { PaymentType } from "@prisma/client";
import { shopConfig } from "@/lib/config";
import { DEFAULT_TERM, type CreditTerm } from "@/lib/credit";

/**
 * Səbət — localStorage-də saxlanılır, ona görə giriş/qeydiyyatdan sonra da qalır.
 * Buradakı qiymətlər yalnız göstərmək üçündür; sorğu göndəriləndə server
 * qiyməti və ehtiyatı bazadan yenidən oxuyur.
 */

export type CartLine = {
  slug: string;
  model: string;
  brandName: string;
  /** Endirim çıxılmış nağd qiymət */
  priceQepik: number;
  /** Endirim çıxılmış kredit qiyməti */
  creditPriceQepik: number;
  image: string | null;
  dialColor: string | null;
  caseMaterial: string | null;
  quantity: number;
  stock: number;
  trackStock: boolean;
};

export type CartItemInput = Omit<CartLine, "quantity">;

export type FreshCartLine = Pick<
  CartLine,
  "slug" | "priceQepik" | "creditPriceQepik" | "stock" | "trackStock"
>;

type CartState = {
  lines: CartLine[];
  termMonths: CreditTerm;
  /** Nağd, yoxsa kreditlə alınır */
  payment: PaymentType;
  isOpen: boolean;
  lastAddedSlug: string | null;

  open: () => void;
  close: () => void;
  toggle: () => void;
  setTerm: (term: CreditTerm) => void;
  setPayment: (payment: PaymentType) => void;

  add: (item: CartItemInput, quantity?: number) => void;
  remove: (slug: string) => void;
  setQuantity: (slug: string, quantity: number) => void;
  clear: () => void;
  /** Göndərilən sorğudakı sayları çıxır — bu vaxt başqa vərəqdə əlavə olunanlar qalır */
  removeSubmitted: (sent: Pick<CartLine, "slug" | "quantity">[]) => void;
  reconcile: (fresh: FreshCartLine[]) => {
    priceChanged: boolean;
    stockAdjusted: boolean;
    removed: boolean;
  };
};

function maxFor(line: Pick<CartLine, "stock" | "trackStock">): number {
  if (!line.trackStock) return shopConfig.maxQuantityPerLine;
  return Math.max(0, Math.min(line.stock, shopConfig.maxQuantityPerLine));
}

const STORAGE_KEY = "sg-cart-v2";

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      termMonths: DEFAULT_TERM,
      payment: "CREDIT",
      isOpen: false,
      lastAddedSlug: null,

      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      toggle: () => set((s) => ({ isOpen: !s.isOpen })),
      setTerm: (termMonths) => set({ termMonths }),
      setPayment: (payment) => set({ payment }),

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

      removeSubmitted: (sent) => {
        const bySlug = new Map(sent.map((l) => [l.slug, l.quantity]));
        set((s) => ({
          lines: s.lines
            .map((l) => ({ ...l, quantity: l.quantity - (bySlug.get(l.slug) ?? 0) }))
            .filter((l) => l.quantity > 0),
          lastAddedSlug: null,
        }));
      },

      reconcile: (fresh) => {
        const bySlug = new Map(fresh.map((f) => [f.slug, f]));
        let priceChanged = false;
        let stockAdjusted = false;
        let removed = false;

        const lines: CartLine[] = [];
        for (const line of get().lines) {
          const f = bySlug.get(line.slug);
          const limit = f ? maxFor(f) : 0;
          if (!f || limit === 0) {
            removed = true;
            continue;
          }
          if (f.priceQepik !== line.priceQepik || f.creditPriceQepik !== line.creditPriceQepik) {
            priceChanged = true;
          }
          const quantity = Math.min(line.quantity, limit);
          if (quantity !== line.quantity) stockAdjusted = true;

          lines.push({ ...line, ...f, quantity });
        }

        set({ lines });
        return { priceChanged, stockAdjusted, removed };
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        lines: state.lines,
        termMonths: state.termMonths,
        payment: state.payment,
      }),
      version: 1,
    },
  ),
);

// Başqa vərəqdə səbət dəyişəndə bu vərəq də yenilənsin: köhnə siyahı göndərilməsin
// və geri yazılmasın. (Serverdə `window` yoxdur.)
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    // `key === null` — bütün yaddaş təmizlənib
    if (e.key === STORAGE_KEY || e.key === null) void useCart.persist?.rehydrate();
  });
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.priceQepik * l.quantity, 0);
}

export function cartCreditTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.creditPriceQepik * l.quantity, 0);
}
