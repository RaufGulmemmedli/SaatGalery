import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ChevronRight } from "lucide-react";
import {
  getProductBySlug,
  getRelatedProducts,
  incrementProductView,
  isInStock,
} from "@/lib/queries";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductCard } from "@/components/product/ProductCard";
import { AddToCart } from "@/components/product/AddToCart";
import { CreditPlan } from "@/components/product/CreditPlan";
import { WishlistButton } from "@/components/product/WishlistButton";
import { StickyAddToCart } from "@/components/product/StickyAddToCart";
import { RecentlyViewed, TrackRecentlyViewed } from "@/components/product/RecentlyViewed";
import { seedFromSlug } from "@/components/product/ProductImage";
import { toCartItem } from "@/components/product/cartItem";
import { Badge, DiscountBadge, MonthlyFrom, Price } from "@/components/ui/Primitives";
import { SectionHeader } from "@/components/ui/Section";
import { formatAzn, qepikToSchemaPrice } from "@/lib/money";
import { monthlyFromQepik } from "@/lib/catalog/pricing";
import { siteConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: t.errors.notFoundTitle };

  const title = p.metaTitle || `${p.brandName} ${p.model}`;
  const description =
    p.metaDescription ||
    p.shortDesc ||
    `${p.brandName} ${p.model} — nağd ${formatAzn(p.priceQepik)}, kreditlə ayda ${formatAzn(
      monthlyFromQepik(p.creditPriceQepik),
    )}-dan.`;

  return {
    title,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      ...(p.image ? { images: [{ url: p.image }] } : {}),
    },
  };
}

const STEPS = [
  "Saatı səbətə əlavə edin — bunun üçün qeydiyyat lazım deyil.",
  "Telefon nömrəniz və şifrə ilə daxil olun. Nağd alış üçün ad, soyad, əlaqə nömrəsi və ünvan kifayətdir; kredit üçün əlavə olaraq şəxsiyyət vəsiqənizin hər iki üzünün şəkli və iki əlaqə nömrəsi lazım olacaq.",
  "Satıcı sizə zəng edib şərtləri dəqiqləşdirəcək. Statusu “Hesabım” bölməsindən izləyə bilərsiniz.",
];

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  after(() => incrementProductView(slug));

  const related = await getRelatedProducts(product, 4);
  const stocked = isInStock(product);
  const seed = seedFromSlug(product.slug);
  const title = `${product.brandName} ${product.model}`;
  const cartItem = toCartItem(product);
  const cashSaving = product.oldPriceQepik ? product.oldPriceQepik - product.priceQepik : 0;
  const creditSaving = product.creditOldPriceQepik
    ? product.creditOldPriceQepik - product.creditPriceQepik
    : 0;

  const specs: { label: string; value: string }[] = [];
  const s = t.product.specs;
  specs.push({ label: s.brand, value: product.brandName });
  if (product.categoryName) specs.push({ label: s.category, value: product.categoryName });
  specs.push({ label: s.gender, value: t.gender[product.gender] });
  if (product.movement) specs.push({ label: s.movement, value: t.movement[product.movement] });
  if (product.caseDiameterMm)
    specs.push({ label: s.caseDiameter, value: `${product.caseDiameterMm} mm` });
  if (product.caseMaterial) specs.push({ label: s.caseMaterial, value: product.caseMaterial });
  if (product.strapMaterial) specs.push({ label: s.strapMaterial, value: product.strapMaterial });
  if (product.glassType) specs.push({ label: s.glassType, value: product.glassType });
  if (product.waterResistance)
    specs.push({ label: s.waterResistance, value: product.waterResistance });
  if (product.dialColor) specs.push({ label: s.dialColor, value: product.dialColor });
  if (product.warrantyMonths)
    specs.push({ label: s.warranty, value: `${product.warrantyMonths} ay` });

  // Strukturlaşdırılmış data — yalnız bazada olan faktlar
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    brand: { "@type": "Brand", name: product.brandName },
    ...(product.reference ? { mpn: product.reference } : {}),
    ...(product.description ? { description: product.description } : {}),
    ...(product.image ? { image: [new URL(product.image, siteConfig.url).toString()] } : {}),
    offers: {
      "@type": "Offer",
      url: new URL(`/product/${product.slug}`, siteConfig.url).toString(),
      priceCurrency: "AZN",
      price: qepikToSchemaPrice(product.priceQepik),
      availability: stocked ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // "<" qaçırılır: təsvirdəki "</script>" səhifəni poza bilməsin.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <TrackRecentlyViewed slug={product.slug} />

      <div className="container-lux pb-16 pt-28 sm:pt-36">
        {/* breadcrumb */}
        <nav aria-label="Naviqasiya yolu" className="mb-6 sm:mb-8">
          <ol className="flex flex-wrap items-center gap-1.5 font-sans text-[0.75rem] uppercase tracking-[0.14em] text-muted">
            <li>
              <Link href="/" className="transition-colors hover:text-gold-deep">
                {t.nav.home}
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight size={11} strokeWidth={1.4} aria-hidden="true" />
              <Link href="/shop" className="transition-colors hover:text-gold-deep">
                {t.nav.shop}
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronRight size={11} strokeWidth={1.4} aria-hidden="true" />
              <Link
                href={`/brands/${product.brandSlug}`}
                className="transition-colors hover:text-gold-deep"
              >
                {product.brandName}
              </Link>
            </li>
            <li aria-current="page" className="flex items-center gap-1.5 text-ink">
              <ChevronRight size={11} strokeWidth={1.4} aria-hidden="true" />
              {product.model}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-16">
          <ProductGallery
            images={product.images}
            title={title}
            dialColor={product.dialColor}
            caseMaterial={product.caseMaterial}
            seed={seed}
          />

          <div className="flex min-w-0 flex-col">
            <div className="mb-3 flex flex-wrap items-center gap-1.5 empty:hidden">
              {product.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
              {product.isBestseller && <Badge tone="ink">{t.product.badgeBestseller}</Badge>}
              <DiscountBadge
                priceQepik={product.priceQepik}
                oldPriceQepik={product.oldPriceQepik}
              />
            </div>

            <Link
              href={`/brands/${product.brandSlug}`}
              className="label-muted w-fit transition-colors hover:text-gold-deep"
            >
              {product.brandName}
            </Link>

            <h1 className="mt-2 break-words text-[clamp(1.8rem,3.6vw,2.8rem)]">{product.model}</h1>

            {product.reference && (
              <p className="mt-2 font-sans text-xs text-muted">
                {t.product.reference}: {product.reference}
              </p>
            )}

            {/* qiymətlər */}
            <div className="mt-5 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2">
              <div className="bg-cream p-4">
                <p className="label-muted mb-1.5">Nağd qiymət</p>
                <Price
                  priceQepik={product.priceQepik}
                  oldPriceQepik={product.oldPriceQepik}
                  size="lg"
                />
                {cashSaving > 0 && (
                  <p className="mt-1 font-sans text-xs text-emerald-700">
                    Endirim: {formatAzn(cashSaving)}
                  </p>
                )}
              </div>
              <div className="bg-cream p-4">
                <p className="label-muted mb-1.5">Kredit qiyməti</p>
                <Price
                  priceQepik={product.creditPriceQepik}
                  oldPriceQepik={product.creditOldPriceQepik}
                  size="lg"
                />
                {creditSaving > 0 && (
                  <p className="mt-1 font-sans text-xs text-emerald-700">
                    Endirim: {formatAzn(creditSaving)}
                  </p>
                )}
                <MonthlyFrom creditPriceQepik={product.creditPriceQepik} className="mt-1" />
              </div>
            </div>

            <div className="mt-6">
              <CreditPlan
                priceQepik={product.priceQepik}
                creditPriceQepik={product.creditPriceQepik}
              />
            </div>

            <p className="mt-6 flex flex-wrap items-center gap-2 font-sans text-xs uppercase tracking-[0.16em]">
              <span
                className={`inline-block size-1.5 rounded-full ${stocked ? "bg-emerald-600" : "bg-red-600"}`}
                aria-hidden="true"
              />
              <span className={stocked ? "text-emerald-700" : "text-red-700"}>
                {stocked
                  ? product.trackStock && product.stock <= 3
                    ? t.product.lowStock
                    : t.product.inStock
                  : t.product.outOfStock}
              </span>
              {stocked && product.trackStock && (
                <span className="text-muted">· {t.product.stockCount(product.stock)}</span>
              )}
            </p>

            <div className="mt-4 flex flex-col gap-4">
              <AddToCart item={cartItem} inStock={stocked} withQuantity full size="lg" />
              <WishlistButton slug={product.slug} withLabel className="w-fit py-1" />
            </div>

            {product.shortDesc && (
              <p className="mt-6 max-w-prose text-sm leading-relaxed text-muted">
                {product.shortDesc}
              </p>
            )}

            {/* kreditlə alış addımları */}
            <section className="mt-8 border border-line bg-sand/60 p-5">
              <h2 className="font-sans text-sm font-medium text-ink">Kreditlə necə alınır?</h2>
              <ol className="mt-3 flex flex-col gap-3">
                {STEPS.map((step, i) => (
                  <li key={step} className="flex gap-3 text-sm leading-relaxed text-charcoal">
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-full border border-gold font-sans text-xs text-gold-deep"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 font-sans text-xs leading-relaxed text-muted">
                Saytda heç bir ödəniş alınmır. Sorğu göndərmək kreditin təsdiqi demək deyil.
              </p>
            </section>

            {/* xüsusiyyətlər */}
            <div className="mt-10 border-t border-line pt-8">
              <h2 className="mb-5 font-sans text-[0.75rem] uppercase tracking-[0.22em] text-gold-deep">
                {t.product.specifications}
              </h2>
              <dl className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                {specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-baseline justify-between gap-4 border-b border-line py-3"
                  >
                    <dt className="font-sans text-xs uppercase tracking-[0.12em] text-muted">
                      {spec.label}
                    </dt>
                    <dd className="min-w-0 break-words text-right font-sans text-sm text-ink">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {product.description && (
              <div className="mt-10">
                <h2 className="mb-4 font-sans text-[0.75rem] uppercase tracking-[0.22em] text-gold-deep">
                  {t.product.description}
                </h2>
                <div className="max-w-prose whitespace-pre-line break-words text-sm leading-relaxed text-muted">
                  {product.description}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-line py-16 sm:py-20">
          <div className="container-lux">
            <SectionHeader title={t.product.related} />
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <RecentlyViewed excludeSlug={product.slug} />

      <StickyAddToCart item={cartItem} inStock={stocked} />
    </>
  );
}
