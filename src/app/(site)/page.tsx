import { Hero } from "@/components/home/Hero";
import {
  CreditInfo,
  EmptyCatalog,
  Faq,
  FeaturedCollections,
  HowItWorks,
  ProductRail,
  ShopByBrand,
} from "@/components/home/HomeSections";
import {
  getBanners,
  getBestsellers,
  getBrandsWithCounts,
  getFeaturedCollections,
  getNewArrivals,
} from "@/lib/queries";
import { t } from "@/lib/i18n";

// Bazadan canlı oxunur — build zamanı DB tələb olunmur.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [banners, collections, bestsellers, brands, newArrivals] = await Promise.all([
    getBanners("HERO"),
    getFeaturedCollections(4),
    getBestsellers(8),
    getBrandsWithCounts(),
    getNewArrivals(8),
  ]);

  const catalogEmpty = bestsellers.length === 0 && newArrivals.length === 0;

  return (
    <>
      <Hero banner={banners[0] ?? null} />

      <HowItWorks />

      {catalogEmpty && <EmptyCatalog />}

      <ProductRail
        products={bestsellers}
        eyebrow={t.sections.bestsellersEyebrow}
        title={t.sections.bestsellersTitle}
        href="/shop?sort=popular"
        id="bestsellers"
      />

      <CreditInfo />

      <ProductRail
        products={newArrivals}
        eyebrow={t.sections.newArrivalsEyebrow}
        title={t.sections.newArrivalsTitle}
        sub={t.sections.newArrivalsSub}
        href="/shop?sort=newest"
      />

      <FeaturedCollections collections={collections} />

      <ShopByBrand brands={brands} />

      <Faq />
    </>
  );
}
