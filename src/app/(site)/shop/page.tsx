import type { Metadata } from "next";
import { CatalogView } from "@/components/shop/CatalogView";
import { PageHeader } from "@/components/ui/Primitives";
import { getFilterOptions, getProducts } from "@/lib/queries";
import { parseShopParams, type RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.shop.title,
  description: `${t.shop.subtitle} — ${t.brand.name}. Nağd və kreditlə saatlar.`,
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const params = parseShopParams(raw);

  const [result, options] = await Promise.all([getProducts(params), getFilterOptions()]);

  return (
    <>
      <PageHeader
        eyebrow={t.brand.tagline}
        title={params.q ? t.shop.searchResultsFor(params.q) : t.shop.title}
        sub={params.q ? undefined : t.shop.subtitle}
      />
      <CatalogView result={result} options={options} pathname="/shop" searchParams={raw} />
    </>
  );
}
