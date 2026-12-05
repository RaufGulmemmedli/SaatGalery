"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { SORT_OPTIONS, type SortOption } from "@/lib/validators";
import { t } from "@/lib/i18n";

const LABELS: Record<SortOption, string> = {
  newest: t.shop.sortNewest,
  "price-asc": t.shop.sortPriceAsc,
  "price-desc": t.shop.sortPriceDesc,
  popular: t.shop.sortPopular,
};

export function SortSelect({ pathname }: { pathname: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const value = (params.get("sort") as SortOption | null) ?? "newest";

  function onChange(next: string) {
    const sp = new URLSearchParams(params.toString());
    if (next === "newest") sp.delete("sort");
    else sp.set("sort", next);
    sp.delete("page");
    const qs = sp.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="relative">
      <label htmlFor="sort" className="sr-only">
        {t.shop.sort}
      </label>
      <select
        id="sort"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 max-w-full appearance-none border border-line bg-transparent pl-3 pr-9 font-sans text-base text-ink transition-colors hover:border-gold focus:border-gold focus:outline-none sm:h-9 sm:pl-4 sm:text-[0.75rem] sm:uppercase sm:tracking-[0.14em]"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt} value={opt} className="bg-cream text-ink">
            {LABELS[opt]}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        strokeWidth={1.4}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
      />
    </div>
  );
}
