"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { FilterOptions } from "@/lib/queries";
import { Button, buttonClass } from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { GENDERS } from "@/lib/validators";
import { t } from "@/lib/i18n";

type Props = {
  options: FilterOptions;
  pathname: string;
  total: number;
  hideBrand?: boolean;
};

export function ShopFilters({ options, pathname, total, hideBrand = false }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  // Mobil panel açıq ikən tarixçəyə bir qeyd düşür — "geri" hər seçimi ayrıca qaytarmasın
  const pushedInDrawer = useRef(false);
  // Filtrlər iki yerdə render olunur (sütun + mobil panel) — id-lər təkrarlanmasın.
  const uid = useId();

  const current = {
    brand: hideBrand ? [] : splitParam(params.get("brand")),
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

  function navigate(qs: string) {
    const url = qs ? `${pathname}?${qs}` : pathname;
    if (open && pushedInDrawer.current) {
      router.replace(url, { scroll: false });
    } else {
      pushedInDrawer.current = open;
      router.push(url, { scroll: false });
    }
  }

  useEffect(() => {
    if (!open) return;
    pushedInDrawer.current = false;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function apply(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    next.delete("page");
    navigate(next.toString());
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
    navigate(next.toString());
  }

  function submitPrice(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const min = String(fd.get("min") ?? "").trim();
    const max = String(fd.get("max") ?? "").trim();
    if (min === current.min && max === current.max) return;
    apply({ min: min || undefined, max: max || undefined });
  }

  const body = (prefix: string) => (
    <div className="flex flex-col gap-9">
      {!hideBrand && options.brands.length > 0 && (
        <FilterGroup title={t.shop.filterBrand}>
          {options.brands.map((b) => (
            <Checkbox
              key={b.slug}
              id={`${prefix}-brand-${b.slug}`}
              checked={current.brand.includes(b.slug)}
              onChange={() => toggleMulti("brand", b.slug)}
              label={<CountLabel name={b.name} count={b.count} />}
            />
          ))}
        </FilterGroup>
      )}

      {options.categories.length > 0 && (
        <FilterGroup title={t.shop.filterCategory}>
          {options.categories.map((c) => (
            <Checkbox
              key={c.slug}
              id={`${prefix}-cat-${c.slug}`}
              checked={current.category.includes(c.slug)}
              onChange={() => toggleMulti("category", c.slug)}
              label={<CountLabel name={c.name} count={c.count} />}
            />
          ))}
        </FilterGroup>
      )}

      <FilterGroup title={t.shop.filterGender}>
        {GENDERS.map((g) => (
          <Checkbox
            key={g}
            id={`${prefix}-gender-${g}`}
            checked={current.gender.includes(g)}
            onChange={() => toggleMulti("gender", g)}
            label={t.gender[g]}
          />
        ))}
      </FilterGroup>

      {options.materials.length > 0 && (
        <FilterGroup title={t.shop.filterCaseMaterial}>
          {options.materials.map((m, i) => (
            <Checkbox
              key={m}
              id={`${prefix}-mat-${i}`}
              checked={current.material.includes(m)}
              onChange={() => toggleMulti("material", m)}
              label={m}
            />
          ))}
        </FilterGroup>
      )}

      <fieldset className="min-w-0">
        <legend className="mb-4 font-sans text-[0.75rem] uppercase tracking-[0.16em] text-ink">
          Nağd qiymət (₼)
        </legend>
        <form
          // Açar: filtr sıfırlananda sahələr də yenilənsin.
          key={`${current.min}-${current.max}`}
          id={`${prefix}-price`}
          onSubmit={submitPrice}
          className="flex items-end gap-2"
        >
          <Field label={t.shop.priceMin} htmlFor={`${prefix}-min`} className="min-w-0">
            <Input
              id={`${prefix}-min`}
              name="min"
              type="number"
              min={0}
              inputMode="numeric"
              defaultValue={current.min}
              placeholder={String(options.priceMinAzn)}
              className="px-3 py-2"
            />
          </Field>
          <Field label={t.shop.priceMax} htmlFor={`${prefix}-max`} className="min-w-0">
            <Input
              id={`${prefix}-max`}
              name="max"
              type="number"
              min={0}
              inputMode="numeric"
              defaultValue={current.max}
              placeholder={String(options.priceMaxAzn)}
              className="px-3 py-2"
            />
          </Field>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="min-h-10 shrink-0 px-3 sm:px-3"
            aria-label="Qiymət filtrini tətbiq et"
          >
            →
          </Button>
        </form>
      </fieldset>

      <Checkbox
        id={`${prefix}-stock`}
        checked={current.stock}
        onChange={(e) => apply({ stock: e.currentTarget.checked ? "1" : undefined })}
        label={t.shop.filterInStock}
      />

      {activeCount > 0 && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="justify-start px-0 sm:px-0">
          {t.shop.clearFilters} ({activeCount})
        </Button>
      )}
    </div>
  );

  const drawerId = `${uid}-m`;

  return (
    <>
      {/* mobil açar */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClass("outline", "sm", "min-h-11 lg:hidden")}
        aria-haspopup="dialog"
      >
        <SlidersHorizontal size={14} strokeWidth={1.4} />
        {t.shop.filters}
        {activeCount > 0 && <span className="text-gold-deep">({activeCount})</span>}
      </button>

      {/* desktop sütun */}
      <aside className="hidden lg:block" aria-label={t.shop.filters}>
        <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1">
          <h2 className="mb-8 font-sans text-[0.75rem] uppercase tracking-[0.22em] text-gold-deep">
            {t.shop.filters}
          </h2>
          {body(`${uid}-d`)}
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
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="font-display text-xl font-light">{t.shop.filters}</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t.common.close}
                  className="p-2 text-muted hover:text-gold-deep"
                >
                  <X size={20} strokeWidth={1.3} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6">
                {body(drawerId)}
              </div>
              <div className="border-t border-line p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <Button
                  className="w-full"
                  onClick={() => {
                    // Yazılıb, amma təsdiqlənməmiş qiymət aralığı itməsin.
                    const form = document.getElementById(`${drawerId}-price`);
                    if (form instanceof HTMLFormElement) form.requestSubmit();
                    setOpen(false);
                  }}
                >
                  Nəticələrə bax ({total})
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function CountLabel({ name, count }: { name: string; count: number }) {
  return (
    <span>
      {name} <span className="font-sans text-[0.75rem] tabular-nums text-muted">({count})</span>
    </span>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-4 font-sans text-[0.75rem] uppercase tracking-[0.16em] text-ink">
        {title}
      </legend>
      <div className="flex max-h-64 flex-col gap-3 overflow-y-auto p-0.5 pr-1">{children}</div>
    </fieldset>
  );
}

function splitParam(value: string | null): string[] {
  if (!value) return [];
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}
