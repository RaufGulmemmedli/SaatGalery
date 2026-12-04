import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck } from "lucide-react";
import {
  getProductBySlug,
  getRelatedProducts,
  incrementProductView,
  isInStock,
} from "@/lib/queries";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductCard } from "@/components/product/ProductCard";
import { AddToCart } from "@/components/product/AddToCart";
import { WishlistButton } from "@/components/product/WishlistButton";
import { StickyAddToCart } from "@/components/product/StickyAddToCart";
import { RecentlyViewed, TrackRecentlyViewed } from "@/components/product/RecentlyViewed";
import { seedFromSlug } from "@/components/product/ProductImage";
import { DemoBadge, Badge, Price, DiscountBadge } from "@/components/ui/Primitives";
import { SectionHeader } from "@/components/ui/Section";
import { qepikToSchemaPrice } from "@/lib/money";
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
    p.metaDescription || p.shortDesc || `${p.brandName} ${p.model} — ${siteConfig.name}`;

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

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  void incrementProductView(slug);

  const related = await getRelatedProducts(product, 4);
  const stocked = isInStock(product);
  const seed = seedFromSlug(product.slug);

  const cartItem = {
    slug: product.slug,
    model: product.model,
    brandName: product.brandName,
    priceQepik: product.priceQepik,
    image: product.image,
    dialColor: product.dialColor,
    caseMaterial: product.caseMaterial,
    stock: product.stock,
    trackStock: product.trackStock,
    isDemo: product.isDemo,
  };

  const specs: { label: string; value: string }[] = [];
  const s = t.product.specs;
  specs.push({ label: s.brand, value: product.brandName });
  if (product.categoryName) specs.push({ label: s.category, value: product.categoryName });
  specs.push({ label: s.gender, value: t.gender[product.gender] });
  if (product.movement)
    specs.push({ label: s.movement, value: t.movement[product.movement as keyof typeof t.movement] });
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
    name: `${product.brandName} ${product.model}`,
    brand: { "@type": "Brand", name: product.brandName },
    ...(product.reference ? { mpn: product.reference } : {}),
    ...(product.description ? { description: product.description } : {}),
    ...(product.image ? { image: [new URL(product.image, siteConfig.url).toString()] } : {}),
    offers: {
      "@type": "Offer",
      url: `${siteConfig.url}/product/${product.slug}`,
      priceCurrency: "AZN",
      price: qepikToSchemaPrice(product.priceQepik),
      availability: stocked
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TrackRecentlyViewed slug={product.slug} />

      <div className="container-lux pt-28 sm:pt-36">
        {/* breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex flex-wrap items-center gap-1.5 font-sans text-[11px] uppercase tracking-[0.14em] text-muted">
            <li>
              <Link href="/" className="transition-colors hover:text-gold-deep">
                {t.nav.home}
              </Link>
            </li>
            <ChevronRight size={11} strokeWidth={1.4} aria-hidden="true" />
            <li>
              <Link href="/shop" className="transition-colors hover:text-gold-deep">
                {t.nav.shop}
              </Link>
            </li>
            <ChevronRight size={11} strokeWidth={1.4} aria-hidden="true" />
            <li>
              <Link
                href={`/brands/${product.brandSlug}`}
                className="transition-colors hover:text-gold-deep"
              >
                {product.brandName}
              </Link>
            </li>
            <ChevronRight size={11} strokeWidth={1.4} aria-hidden="true" />
            <li aria-current="page" className="text-ink">
              {product.model}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
          <ProductGallery
            images={product.images.length ? product.images : [{ url: null, alt: null }]}
            title={`${product.brandName} ${product.model}`}
            dialColor={product.dialColor}
            caseMaterial={product.caseMaterial}
            seed={seed}
          />

          <div className="flex flex-col">
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              {product.isDemo && <DemoBadge />}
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

            <h1 className="mt-3 text-[clamp(1.8rem,3.6vw,2.8rem)]">{product.model}</h1>

            {product.reference && (
              <p className="mt-2 font-sans text-xs text-muted">
                {t.product.reference}: {product.reference}
              </p>
            )}

            <div className="mt-6">
              <Price
                priceQepik={product.priceQepik}
                oldPriceQepik={product.oldPriceQepik}
                size="lg"
              />
            </div>

            <p className="mt-4 flex items-center gap-2 font-sans text-xs uppercase tracking-[0.16em]">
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

            {product.shortDesc && (
              <p className="mt-6 max-w-prose text-sm leading-relaxed text-muted">
                {product.shortDesc}
              </p>
            )}

            {product.isDemo && (
              <p className="mt-6 border-l-2 border-amber-400/50 pl-4 font-sans text-xs leading-relaxed text-amber-800">
                {t.common.demoNotice}
              </p>
            )}

            <div className="mt-8 flex flex-col gap-4">
              <AddToCart item={cartItem} inStock={stocked} withQuantity full />
              <WishlistButton slug={product.slug} withLabel className="w-fit" />
            </div>

            {/* xüsusiyyətlər */}
            <div className="mt-12 border-t border-line pt-8">
              <h2 className="mb-5 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
                {t.product.specifications}
              </h2>
              {specs.length === 0 ? (
                <p className="text-sm text-muted">{t.product.noSpecs}</p>
              ) : (
                <dl className="grid grid-cols-1 gap-x-10 sm:grid-cols-2">
                  {specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-baseline justify-between gap-4 border-b border-line py-3"
                    >
                      <dt className="font-sans text-xs uppercase tracking-[0.12em] text-muted">
                        {spec.label}
                      </dt>
                      <dd className="text-right font-sans text-sm text-ink">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            {product.description && (
              <div className="mt-10">
                <h2 className="mb-4 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
                  {t.product.description}
                </h2>
                <div className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-muted">
                  {product.description}
                </div>
              </div>
            )}

            {/* zəmanət & çatdırılma */}
            <div className="mt-10 flex flex-col gap-px border border-line bg-line">
              <InfoRow
                icon={<ShieldCheck size={16} strokeWidth={1.3} />}
                title={t.product.warranty}
                body={
                  product.warrantyMonths
                    ? `${product.warrantyMonths} ay. ${t.product.warrantyBody}`
                    : t.product.warrantyBody
                }
              />
              <InfoRow
                icon={<Truck size={16} strokeWidth={1.3} />}
                title={t.product.delivery}
                body={t.product.deliveryBody}
              />
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-20 border-t border-line py-16 sm:py-20">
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

function InfoRow({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <details className="group bg-ivory">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 font-sans text-sm text-ink transition-colors hover:text-gold-deep">
        <span className="text-gold-deep">{icon}</span>
        {title}
        <span className="ml-auto text-muted transition-transform duration-300 group-open:rotate-45">
          +
        </span>
      </summary>
      <p className="px-5 pb-5 text-sm leading-relaxed text-muted">{body}</p>
    </details>
  );
}
