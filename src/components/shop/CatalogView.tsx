import { Suspense } from "react";
import type { FilterOptions, ProductListResult } from "@/lib/queries";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilters } from "./ShopFilters";
import { SortSelect } from "./SortSelect";
import { Pagination } from "./Pagination";
import { EmptyState } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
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
}: {
  result: ProductListResult;
  options: FilterOptions;
  pathname: string;
  searchParams: Record<string, string | string[] | undefined>;
  showFilters?: boolean;
}) {
  return (
    <div className="container-lux py-12 sm:py-16">
      <div
        className={
          showFilters
            ? "grid grid-cols-1 gap-10 lg:grid-cols-[250px_1fr] lg:gap-14"
            : "grid grid-cols-1"
        }
      >
        {showFilters && (
          <Suspense fallback={<div className="hidden lg:block" />}>
            <ShopFilters options={options} pathname={pathname} />
          </Suspense>
        )}

        <div>
          <div className="mb-10 flex items-center justify-between gap-4 border-b border-line pb-5">
            <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-muted">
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
            <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-3 xl:grid-cols-4">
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

