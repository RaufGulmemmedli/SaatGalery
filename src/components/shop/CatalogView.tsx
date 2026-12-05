import { Suspense } from "react";
import { Watch } from "lucide-react";
import type { FilterOptions, ProductListResult } from "@/lib/queries";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilters } from "./ShopFilters";
import { SortSelect } from "./SortSelect";
import { Pagination } from "./Pagination";
import { EmptyState } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
import { hasActiveFilters, type RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

/**
 * Kataloq görünüşü — /shop, /collections/[slug], /brands/[slug] eyni komponenti
 * istifadə edir ki, filtr/sıralama/səhifələmə davranışı hər yerdə eyni olsun.
 */
export function CatalogView({
  result,
  options,
  pathname,
  searchParams,
  showFilters = true,
  hideBrandFilter = false,
  emptyTitle = "Saatlar tezliklə əlavə olunacaq",
  emptyBody = "Kataloq hazırda doldurulur. Bir az sonra yenidən baxın.",
  emptyAction = { href: "/contact", label: "Bizimlə əlaqə" },
}: {
  result: ProductListResult;
  options: FilterOptions;
  pathname: string;
  searchParams: RawSearchParams;
  showFilters?: boolean;
  hideBrandFilter?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: { href: string; label: string };
}) {
  const filtered = hasActiveFilters(searchParams);

  // Bölmədə ümumiyyətlə məhsul yoxdur — filtr və sıralama göstərməyin mənası yoxdur.
  if (result.total === 0 && !filtered) {
    return (
      <div className="container-lux py-12 sm:py-16">
        <EmptyState
          title={emptyTitle}
          body={emptyBody}
          icon={<Watch size={30} strokeWidth={1} />}
          action={
            <ButtonLink href={emptyAction.href} variant="outline">
              {emptyAction.label}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-lux py-8 sm:py-16">
      <div
        className={
          showFilters
            ? "grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-14"
            : "grid grid-cols-1"
        }
      >
        {showFilters && (
          <Suspense fallback={<div className="hidden lg:block" />}>
            <ShopFilters
              options={options}
              pathname={pathname}
              total={result.total}
              hideBrand={hideBrandFilter}
            />
          </Suspense>
        )}

        <div className="min-w-0">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
            <p className="font-sans text-[0.75rem] uppercase tracking-[0.18em] text-muted">
              {t.shop.results(result.total)}
            </p>
            <Suspense fallback={null}>
              <SortSelect pathname={pathname} />
            </Suspense>
          </div>

          {result.items.length === 0 ? (
            <EmptyState
              title={t.shop.noResults}
              body={t.shop.noResultsHint}
              action={
                <ButtonLink href={pathname} variant="outline" size="sm">
                  {t.shop.clearFilters}
                </ButtonLink>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
              {result.items.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 4} />
              ))}
            </div>
          )}

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            pathname={pathname}
            searchParams={searchParams}
          />
        </div>
      </div>
    </div>
  );
}
