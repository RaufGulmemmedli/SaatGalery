import { Hero } from "@/components/home/Hero";
import { CinematicShowcase } from "@/components/home/CinematicShowcase";
import {
  FeaturedCollections,
  LifestyleGallery,
  NewsletterSection,
  ProductRail,
  ReviewsSection,
  ShopByBrand,
  WhyUs,
} from "@/components/home/HomeSections";
import {
  getApprovedReviews,
  getBanners,
  getBestsellers,
  getBrandsWithCounts,
  getFeaturedCollections,
  getNewArrivals,
  getShowcaseProducts,
} from "@/lib/queries";
import { t } from "@/lib/i18n";

// Bazadan canlı oxunur — build zamanı DB tələb olunmur.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [banners, collections, bestsellers, showcase, brands, newArrivals, reviews] =
    await Promise.all([
      getBanners("HERO"),
      getFeaturedCollections(4),
      getBestsellers(8),
      getShowcaseProducts(3),
      getBrandsWithCounts(),
      getNewArrivals(8),
      getApprovedReviews(3),
    ]);

  return (
    <>
      <Hero banner={banners[0] ?? null} />

      <FeaturedCollections collections={collections} />

      <ProductRail
        products={bestsellers}
        eyebrow={t.sections.bestsellersEyebrow}
        title={t.sections.bestsellersTitle}
        sub={t.sections.bestsellersSub}
        href="/shop?sort=popular"
        tone="cream"
        id="bestsellers"
      />

      <CinematicShowcase products={showcase} />

      <ShopByBrand brands={brands} />

      <ProductRail
        products={newArrivals}
        eyebrow={t.sections.newArrivalsEyebrow}
        title={t.sections.newArrivalsTitle}
        sub={t.sections.newArrivalsSub}
        href="/shop?sort=newest"
      />

      <WhyUs />

      <ReviewsSection reviews={reviews} />

      <LifestyleGallery products={newArrivals} />

      <NewsletterSection />
    </>
  );
}
