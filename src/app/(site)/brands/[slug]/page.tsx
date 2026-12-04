import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/shop/CatalogView";
import { PageHeader } from "@/components/ui/Primitives";
import { getBrandBySlug, getFilterOptions, getProducts } from "@/lib/queries";
import { parseShopParams, type RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return { title: t.errors.notFoundTitle };
  return {
    title: brand.name,
    description: brand.description ?? `${brand.name} — ${t.brands.subtitle}`,
    alternates: { canonical: `/brands/${slug}` },
  };
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const raw = await searchParams;

  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  // Brend səhifədə sabitdir — URL-dəki `brand` parametri nəzərə alınmır.
  const query: RawSearchParams = { ...raw, brand: undefined };

  const [result, options] = await Promise.all([
    getProducts(parseShopParams(query), { brandSlug: slug }),
    getFilterOptions(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow={brand.country ?? t.brands.title}
        title={brand.name}
        sub={brand.description ?? undefined}
      />
      <CatalogView
        result={result}
        options={options}
        pathname={`/brands/${slug}`}
        searchParams={query}
        hideBrandFilter
        emptyTitle="Bu brenddə hələ saat yoxdur"
        emptyBody="Digər modellərə mağazada baxa bilərsiniz."
        emptyAction={{ href: "/shop", label: "Bütün saatlar" }}
      />
    </>
  );
}
