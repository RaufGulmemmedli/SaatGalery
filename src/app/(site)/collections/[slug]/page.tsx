import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/shop/CatalogView";
import { PageHeader } from "@/components/ui/Primitives";
import { getCollectionBySlug, getFilterOptions, getProducts } from "@/lib/queries";
import { parseShopParams, type RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return { title: t.errors.notFoundTitle };
  return {
    title: collection.name,
    description: collection.tagline ?? collection.description ?? t.collections.subtitle,
    alternates: { canonical: `/collections/${slug}` },
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const raw = await searchParams;

  const collection = await getCollectionBySlug(slug);
  if (!collection) notFound();

  const [result, options] = await Promise.all([
    getProducts(parseShopParams(raw), { collectionSlug: slug }),
    getFilterOptions(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow={t.collections.title}
        title={collection.name}
        sub={collection.tagline ?? collection.description ?? undefined}
      />
      <CatalogView
        result={result}
        options={options}
        pathname={`/collections/${slug}`}
        searchParams={raw}
        emptyTitle="Bu kolleksiyada hələ saat yoxdur"
        emptyBody="Digər modellərə mağazada baxa bilərsiniz."
        emptyAction={{ href: "/shop", label: "Bütün saatlar" }}
      />
    </>
  );
}
