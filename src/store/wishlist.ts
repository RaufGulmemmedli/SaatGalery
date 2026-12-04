"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type WishlistState = {
  slugs: string[];
  toggle: (slug: string) => void;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  /** Satışdan çıxmış məhsulları siyahıdan silir (başlıqdakı say düz qalsın) */
  prune: (missing: string[]) => void;
  clear: () => void;
  has: (slug: string) => boolean;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      slugs: [],
      toggle: (slug) =>
        set((s) => ({
          slugs: s.slugs.includes(slug) ? s.slugs.filter((x) => x !== slug) : [slug, ...s.slugs],
        })),
      add: (slug) => set((s) => (s.slugs.includes(slug) ? s : { slugs: [slug, ...s.slugs] })),
      remove: (slug) => set((s) => ({ slugs: s.slugs.filter((x) => x !== slug) })),
      prune: (missing) => set((s) => ({ slugs: s.slugs.filter((x) => !missing.includes(x)) })),
      clear: () => set({ slugs: [] }),
      has: (slug) => get().slugs.includes(slug),
    }),
    {
      name: "sg-wishlist-v1",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

/* --------------------------- son baxılanlar --------------------------- */

type RecentState = {
  slugs: string[];
  push: (slug: string) => void;
};

export const useRecentlyViewed = create<RecentState>()(
  persist(
    (set) => ({
      slugs: [],
      push: (slug) =>
        set((s) => ({ slugs: [slug, ...s.slugs.filter((x) => x !== slug)].slice(0, 12) })),
    }),
    {
      name: "sg-recent-v1",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);
