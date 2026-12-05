import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { CsvImport, QuickDiscount } from "@/components/admin/ProductTools";
import { Badge } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Pagination } from "@/components/shop/Pagination";
import { listAdminProducts, PRODUCT_FILTERS, type ProductFilter } from "@/server/queries/admin";
import { can } from "@/lib/auth";
import { applyDiscount, DEFAULT_TERM, monthlyPlan } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "./_lib/guard";
import { isSafeImageUrl } from "./_lib/price";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.products.title };

const FILTER_LABELS: Record<ProductFilter, string> = {
  all: "Hamısı",
  discounted: "Endirimli",
  hidden: "Passiv",
  soldout: "Ehtiyatı bitən",
};

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("product.read");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  // `saved` yalnız bildiriş üçündür — səhifələmə linklərinə keçməsin
  const { saved, ...raw } = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : undefined;
  const filter = PRODUCT_FILTERS.find((f) => f === raw.filter) ?? "all";

  const result = await listAdminProducts(q, Number(raw.page) || 1, filter);
  const canWrite = can(user.role, "product.write");

  const filterHref = (value: ProductFilter) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (value !== "all") params.set("filter", value);
    const query = params.toString();
    return query ? `/admin/products?${query}` : "/admin/products";
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-light">{t.admin.products.title}</h1>
          <p className="mt-1 font-sans text-xs text-muted">{t.shop.results(result.total)}</p>
        </div>
        {canWrite && (
          <ButtonLink href="/admin/products/new" size="sm">
            <Plus size={14} strokeWidth={1.6} />
            {t.admin.products.new}
          </ButtonLink>
        )}
      </header>

      {saved === "1" && <Notice tone="success">{t.admin.products.saved}</Notice>}

      <div className="flex flex-col gap-3">
        <form method="get" className="flex gap-2">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <input
            type="search"
            name="q"
            defaultValue={q ?? ""}
            placeholder={t.nav.searchPlaceholder}
            aria-label={t.nav.search}
            className="w-full min-w-0 max-w-sm border border-line bg-transparent px-4 py-2.5 font-sans text-base text-ink placeholder:text-muted focus:border-gold focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            className="shrink-0 border border-line px-4 font-sans text-[0.75rem] uppercase tracking-[0.16em] text-ink transition-colors hover:border-gold hover:text-gold-deep"
          >
            {t.nav.search}
          </button>
        </form>

        <nav aria-label="Filtr" className="flex flex-wrap gap-2">
          {PRODUCT_FILTERS.map((value) => (
            <Link
              key={value}
              href={filterHref(value)}
              aria-current={filter === value ? "page" : undefined}
              className={cn(
                "border px-3.5 py-2 font-sans text-[0.6875rem] uppercase tracking-[0.14em] transition-colors",
                filter === value
                  ? "border-gold text-gold-deep"
                  : "border-line text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              {FILTER_LABELS[value]}
            </Link>
          ))}
        </nav>
      </div>

      <AdminCard>
        {result.items.length === 0 ? (
          <p className="py-10 text-center font-sans text-sm text-muted">
            {q || filter !== "all" ? "Axtarışa uyğun məhsul tapılmadı." : t.admin.products.empty}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {result.items.map((p) => {
              const cash = applyDiscount(p.priceQepik, p.cashDiscountQepik);
              const credit = applyDiscount(p.creditPriceQepik, p.creditDiscountQepik);
              const image = p.images[0]?.url;
              return (
                <li key={p.id} className="flex gap-3 py-4 first:pt-0 last:pb-0 sm:gap-4">
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-sand">
                    {image && isSafeImageUrl(image) && (
                      <Image src={image} alt={p.model} fill sizes="64px" className="object-cover" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-sans text-[0.75rem] text-muted">
                      {p.brand.name}
                      {p.category && ` · ${p.category.name}`}
                    </p>
                    <p className="break-words font-sans text-sm text-ink">{p.model}</p>

                    <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <PriceCell
                        label="Nağd"
                        final={cash}
                        base={p.priceQepik}
                        discount={p.cashDiscountQepik}
                      />
                      <PriceCell
                        label="Kredit"
                        final={credit}
                        base={p.creditPriceQepik}
                        discount={p.creditDiscountQepik}
                        note={`${DEFAULT_TERM} ay × ${formatAzn(monthlyPlan(credit, DEFAULT_TERM).monthlyQepik)}`}
                      />
                    </dl>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "mr-1 font-sans text-[0.75rem]",
                          p.trackStock && p.stock <= 2 ? "text-amber-700" : "text-muted",
                        )}
                      >
                        {p.trackStock ? `Ehtiyat: ${p.stock}` : "Ehtiyat izlənmir"}
                      </span>
                      {!p.isActive && <Badge tone="muted">Passiv</Badge>}
                      {p.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
                      {p.isBestseller && <Badge tone="ink">{t.product.badgeBestseller}</Badge>}
                    </div>

                    {canWrite && (
                      <div className="mt-3 flex flex-wrap items-start gap-2">
                        <ButtonLink href={`/admin/products/${p.id}`} variant="outline" size="sm">
                          {t.common.edit}
                        </ButtonLink>
                        <QuickDiscount
                          id={p.id}
                          priceQepik={p.priceQepik}
                          creditPriceQepik={p.creditPriceQepik}
                          cashDiscountQepik={p.cashDiscountQepik}
                          creditDiscountQepik={p.creditDiscountQepik}
                        />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          pathname="/admin/products"
          searchParams={raw}
        />
      </AdminCard>

      {canWrite && (
        <AdminCard title={t.admin.products.importTitle}>
          <CsvImport />
        </AdminCard>
      )}
    </div>
  );
}

function PriceCell({
  label,
  final,
  base,
  discount,
  note,
}: {
  label: string;
  final: number;
  base: number;
  discount: number;
  note?: string;
}) {
  return (
    <div className="font-sans">
      <dt className="text-[0.6875rem] uppercase tracking-wider text-muted">{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
        <span className="text-sm text-ink">{formatAzn(final)}</span>
        {discount > 0 && (
          <>
            <span className="text-[0.75rem] text-muted line-through">{formatAzn(base)}</span>
            <span className="text-[0.75rem] text-emerald-700">−{formatAzn(discount)}</span>
          </>
        )}
        {note && <span className="text-[0.75rem] text-muted">{note}</span>}
      </dd>
    </div>
  );
}
