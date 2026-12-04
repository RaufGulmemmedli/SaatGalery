"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { FilterOptions } from "@/lib/queries";
import { Button, buttonClass } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { GENDERS } from "@/lib/validators";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Props = { options: FilterOptions; pathname: string };

export function ShopFilters({ options, pathname }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  const current = {
    brand: splitParam(params.get("brand")),
    category: splitParam(params.get("category")),
    gender: splitParam(params.get("gender")),
    material: splitParam(params.get("material")),
    min: params.get("min") ?? "",
    max: params.get("max") ?? "",
    stock: params.get("stock") === "1",
  };

  const activeCount =
    current.brand.length +
    current.category.length +
    current.gender.length +
    current.material.length +
    (current.min ? 1 : 0) +
    (current.max ? 1 : 0) +
    (current.stock ? 1 : 0);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  function apply(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleMulti(key: string, value: string) {
    const list = splitParam(params.get(key));
    const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    apply({ [key]: next.length ? next.join(",") : undefined });
  }

  function clearAll() {
    const next = new URLSearchParams();
    const q = params.get("q");
    const sort = params.get("sort");
    if (q) next.set("q", q);
    if (sort) next.set("sort", sort);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function submitPrice(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    apply({
      min: String(fd.get("min") ?? "").trim() || undefined,
      max: String(fd.get("max") ?? "").trim() || undefined,
    });
  }

  const body = (
    <div className="flex flex-col gap-10">
      {options.brands.length > 0 && (
        <FilterGroup title={t.shop.filterBrand}>
          {options.brands.map((b) => (
            <Checkbox
              key={b.slug}
              id={`brand-${b.slug}`}
              checked={current.brand.includes(b.slug)}
              onChange={() => toggleMulti("brand", b.slug)}
              label={
                <span className="flex w-full items-baseline justify-between gap-3">
                  <span>{b.name}</span>
                  <span className="font-sans text-[10px] tabular-nums text-muted">{b.count}</span>
                </span>
              }
            />
          ))}
        </FilterGroup>
      )}

      {options.categories.length > 0 && (
        <FilterGroup title={t.shop.filterCategory}>
          {options.categories.map((c) => (
            <Checkbox
              key={c.slug}
              id={`cat-${c.slug}`}
              checked={current.category.includes(c.slug)}
              onChange={() => toggleMulti("category", c.slug)}
              label={
                <span className="flex w-full items-baseline justify-between gap-3">
                  <span>{c.name}</span>
                  <span className="font-sans text-[10px] tabular-nums text-muted">{c.count}</span>
                </span>
              }
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title={t.shop.filterGender}>
        {GENDERS.map((g) => (
          <Checkbox
            key={g}
            id={`gender-${g}`}
            checked={current.gender.includes(g)}
            onChange={() => toggleMulti("gender", g)}
            label={t.gender[g]}
          />
        ))}
      </FilterGroup>

      {options.materials.length > 0 && (
        <FilterGroup title={t.shop.filterCaseMaterial}>
          {options.materials.map((m) => (
            <Checkbox
              key={m}
              id={`mat-${m}`}
              checked={current.material.includes(m)}
              onChange={() => toggleMulti("material", m)}
              label={m}
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title={t.shop.filterPrice}>
        <form onSubmit={submitPrice} className="flex items-end gap-3">
          <Field label={t.shop.priceMin} htmlFor="min">
            <Input
              id="min"
              name="min"
              type="number"
              min={0}
              inputMode="numeric"
              defaultValue={current.min}
              placeholder={String(options.priceMinAzn)}
              className="py-2 text-sm"
            />
          </Field>
          <Field label={t.shop.priceMax} htmlFor="max">
            <Input
              id="max"
              name="max"
              type="number"
              min={0}
              inputMode="numeric"
              defaultValue={current.max}
              placeholder={String(options.priceMaxAzn)}
              className="py-2 text-sm"
            />
          </Field>
          <Button type="submit" variant="outline" size="sm" className="shrink-0">
            →
          </Button>
        </form>
      </FilterGroup>

      <Checkbox
        id="stock"
        checked={current.stock}
        onChange={(e) => apply({ stock: e.currentTarget.checked ? "1" : undefined })}
        label={t.shop.filterInStock}
      />

      {activeCount > 0 && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="justify-start px-0">
          {t.shop.clearFilters} ({activeCount})
        </Button>
      )}
    </div>
  );

  return (
    <>
      {/* mobil açar */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(buttonClass("outline", "sm"), "lg:hidden")}
      >
        <SlidersHorizontal size={14} strokeWidth={1.4} />
        {t.shop.filters}
        {activeCount > 0 && <span className="text-gold-deep">({activeCount})</span>}
      </button>

      {/* desktop sütun */}
      <aside className="hidden lg:block" aria-label={t.shop.filters}>
        <div className="sticky top-28">
          <h2 className="mb-8 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
            {t.shop.filters}
          </h2>
          {body}
        </div>
      </aside>

      {/* mobil panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[100] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-label={t.common.close}
              tabIndex={-1}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.shop.filters}
              className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col border-r border-line bg-cream"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-line px-6 py-5">
                <h2 className="font-display text-xl font-light">{t.shop.filters}</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t.common.close}
                  className="p-1 text-muted hover:text-gold-deep"
                >
                  <X size={20} strokeWidth={1.3} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-6">{body}</div>
              <div className="border-t border-line p-5">
                <Button onClick={() => setOpen(false)} className="w-full">
                  {t.shop.applyFilters}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-4 font-sans text-[11px] uppercase tracking-[0.16em] text-ink">
        {title}
      </legend>
      <div className="flex max-h-64 flex-col gap-3 overflow-y-auto pr-1">{children}</div>
    </fieldset>
  );
}

function splitParam(value: string | null): string[] {
  if (!value) return [];
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}
