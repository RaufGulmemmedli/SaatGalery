import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Award, Instagram, ShieldCheck, Sparkles, Truck } from "lucide-react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { ProductCard } from "@/components/product/ProductCard";
import { Section, SectionHeader, Container } from "@/components/ui/Section";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { DemoBadge, EmptyState, Stars } from "@/components/ui/Primitives";
import { NewsletterForm } from "./NewsletterForm";
import { WatchIllustration } from "@/components/watch/WatchIllustration";
import { siteConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

const DIALS = ["qara", "mavi", "yaşıl", "şampan", "bordo", "ağ"] as const;

/* ------------------------------------------------- seçilmiş kolleksiyalar */

type CollectionItem = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  imageUrl: string | null;
  isDemo: boolean;
  _count: { products: number };
};

export function FeaturedCollections({ collections }: { collections: CollectionItem[] }) {
  if (!collections.length) return null;

  return (
    <Section tone="ivory">
      <Container>
        <SectionHeader
          eyebrow={t.sections.collectionsEyebrow}
          title={t.sections.collectionsTitle}
          sub={t.sections.collectionsSub}
          href="/collections"
        />

        <RevealGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {collections.map((c, i) => (
            <RevealItem key={c.id}>
              <Link href={`/collections/${c.slug}`} className="group block rounded border border-line/80 bg-cream p-3.5 transition-all duration-500 hover:-translate-y-1.5 hover:border-gold/40 hover:shadow-[0_16px_36px_rgba(20,19,15,0.06)]">
                <div className="relative aspect-[3/4] overflow-hidden rounded bg-sand">
                  {c.imageUrl ? (
                    <Image
                      src={c.imageUrl}
                      alt={c.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-[1400ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center p-9 transition-transform duration-[1400ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-105">
                      <WatchIllustration
                        seed={40 + i * 13}
                        uid={`col-${c.slug}`}
                        dialColor={DIALS[i % DIALS.length]}
                        showStrap={false}
                        className="drop-shadow-[0_16px_28px_rgba(20,19,15,0.16)]"
                      />
                    </div>
                  )}

                  {c.isDemo && <DemoBadge className="absolute left-3 top-3" />}

                  <span className="absolute bottom-3 right-3 flex size-9 items-center justify-center rounded-full border border-line-strong bg-cream/90 text-ink opacity-0 shadow-sm transition-all duration-500 group-hover:opacity-100 group-hover:scale-105">
                    <ArrowUpRight size={15} strokeWidth={1.3} />
                  </span>
                </div>

                <div className="mt-4 px-1">
                  <h3 className="font-display text-xl font-light text-ink transition-colors group-hover:text-gold-deep">
                    {c.name}
                  </h3>
                  {c.tagline && (
                    <p className="mt-1 text-sm leading-relaxed text-muted line-clamp-2">{c.tagline}</p>
                  )}
                  <p className="mt-2.5 font-sans text-[10px] uppercase tracking-[0.2em] text-gold-deep">
                    {t.collections.productsIn(c._count.products)}
                  </p>
                </div>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  );
}

/* -------------------------------------------------------- məhsul cərgəsi */

export function ProductRail({
  products,
  eyebrow,
  title,
  sub,
  href,
  tone = "ivory",
  id,
}: {
  products: ProductCardData[];
  eyebrow: string;
  title: string;
  sub?: string;
  href: string;
  tone?: "ivory" | "cream" | "sand";
  id?: string;
}) {
  if (!products.length) return null;

  return (
    <Section tone={tone} id={id}>
      <Container>
        <SectionHeader eyebrow={eyebrow} title={title} sub={sub} href={href} />

        <RevealGroup className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
          {products.map((p) => (
            <RevealItem key={p.id}>
              <ProductCard product={p} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  );
}

/* -------------------------------------------------------- brend üzrə alış */

type BrandItem = {
  id: string;
  slug: string;
  name: string;
  country: string | null;
  logoUrl: string | null;
  isDemo: boolean;
  _count: { products: number };
};

export function ShopByBrand({ brands }: { brands: BrandItem[] }) {
  if (!brands.length) return null;

  return (
    <Section tone="cream">
      <Container>
        <SectionHeader
          eyebrow={t.sections.brandsEyebrow}
          title={t.sections.brandsTitle}
          sub={t.sections.brandsSub}
          href="/brands"
        />

        <RevealGroup className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {brands.slice(0, 12).map((b) => (
            <RevealItem key={b.id}>
              <Link
                href={`/brands/${b.slug}`}
                className="group flex h-32 flex-col items-center justify-center gap-2 rounded border border-line bg-cream px-4 text-center transition-all duration-500 hover:-translate-y-1 hover:border-gold/40 hover:bg-sand/40 hover:shadow-md sm:h-36"
              >
                {b.logoUrl ? (
                  <Image
                    src={b.logoUrl}
                    alt={b.name}
                    width={120}
                    height={40}
                    className="h-8 w-auto object-contain opacity-80 transition-opacity duration-500 group-hover:opacity-100"
                  />
                ) : (
                  <span className="font-display text-lg font-light tracking-wide text-ink transition-colors duration-500 group-hover:text-gold-deep">
                    {b.name}
                  </span>
                )}
                <span className="font-sans text-[10px] uppercase tracking-[0.18em] text-muted">
                  {t.brands.products(b._count.products)}
                </span>
                {b.isDemo && <DemoBadge />}
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  );
}

/* ------------------------------------------------------------- niyə biz */

const WHY = [
  { icon: ShieldCheck, title: t.why.item1Title, text: t.why.item1Text },
  { icon: Award, title: t.why.item2Title, text: t.why.item2Text },
  { icon: Sparkles, title: t.why.item3Title, text: t.why.item3Text },
  { icon: Truck, title: t.why.item4Title, text: t.why.item4Text },
];

export function WhyUs() {
  return (
    <Section tone="ivory">
      <Container>
        <SectionHeader eyebrow={t.sections.whyEyebrow} title={t.sections.whyTitle} align="center" />

        <RevealGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(({ icon: Icon, title, text }) => (
            <RevealItem key={title}>
              <div className="group flex h-full flex-col items-center gap-5 rounded border border-line bg-cream px-6 py-12 text-center transition-all duration-500 hover:-translate-y-1 hover:border-gold/40 hover:shadow-[0_16px_36px_rgba(20,19,15,0.06)]">
                <div className="flex size-14 items-center justify-center rounded-full border border-gold/30 bg-gold/5 text-gold-deep transition-all duration-500 group-hover:scale-110 group-hover:bg-gold/10">
                  <Icon size={24} strokeWidth={1.2} />
                </div>
                <h3 className="font-display text-xl font-light text-ink transition-colors group-hover:text-gold-deep">{title}</h3>
                <p className="max-w-[24ch] text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  );
}

/* --------------------------------------------------------------- rəylər */

type ReviewItem = {
  id: string;
  authorName: string;
  city: string | null;
  rating: number;
  body: string;
  product: { model: string; slug: string; brand: { name: string } } | null;
};

export function ReviewsSection({ reviews }: { reviews: ReviewItem[] }) {
  return (
    <Section tone="sand">
      <Container>
        <SectionHeader
          eyebrow={t.sections.reviewsEyebrow}
          title={t.sections.reviewsTitle}
          align="center"
        />

        {reviews.length === 0 ? (
          <Reveal>
            <EmptyState title={t.sections.reviewsEmpty} className="mx-auto max-w-2xl" />
          </Reveal>
        ) : (
          <RevealGroup className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <RevealItem key={r.id}>
                <figure className="group flex h-full flex-col gap-6 rounded border border-line bg-cream p-8 transition-all duration-500 hover:-translate-y-1 hover:border-gold/30 hover:shadow-[0_16px_36px_rgba(20,19,15,0.06)]">
                  <div className="flex items-center justify-between">
                    <Stars rating={r.rating} />
                    <span className="font-sans text-[9px] uppercase tracking-[0.2em] text-gold-deep border border-gold/30 rounded-full px-2.5 py-0.5 bg-gold/5">
                      Təsdiqlənmiş Müştəri
                    </span>
                  </div>
                  <blockquote className="flex-1 font-display text-lg font-light leading-relaxed text-ink">
                    “{r.body}”
                  </blockquote>
                  <figcaption className="flex flex-col gap-1 border-t border-line/60 pt-4">
                    <span className="font-sans text-sm font-medium text-ink">{r.authorName}</span>
                    {r.city && <span className="label-muted">{r.city}</span>}
                    {r.product && (
                      <Link
                        href={`/product/${r.product.slug}`}
                        className="link-underline mt-1 w-fit font-sans text-[11px] text-gold-deep"
                      >
                        {r.product.brand.name} {r.product.model}
                      </Link>
                    )}
                  </figcaption>
                </figure>
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      </Container>
    </Section>
  );
}

/* ------------------------------------------------------- lifestyle qalereya */

export function LifestyleGallery({ products }: { products: ProductCardData[] }) {
  const tiles = products.slice(0, 6);

  return (
    <Section tone="ivory">
      <Container>
        <SectionHeader
          eyebrow={t.sections.galleryEyebrow}
          title={t.sections.galleryTitle}
          sub={t.sections.gallerySub}
          href={siteConfig.contact.instagram || undefined}
          hrefLabel={siteConfig.contact.instagram ? "Instagram" : undefined}
        />

        {tiles.length === 0 ? (
          <EmptyState title={t.sections.galleryEmpty} />
        ) : (
          <RevealGroup className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {tiles.map((p, i) => (
              <RevealItem key={p.id}>
                <Link
                  href={`/product/${p.slug}`}
                  className="group relative block aspect-square overflow-hidden bg-sand"
                >
                  <div className="absolute inset-0 flex items-center justify-center p-4 transition-transform duration-[1200ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-110">
                    <WatchIllustration
                      seed={70 + i * 9}
                      uid={`gal-${p.slug}`}
                      dialColor={p.dialColor ?? DIALS[i % DIALS.length]}
                      caseMaterial={p.caseMaterial}
                      showStrap={false}
                    />
                  </div>
                  <div className="absolute inset-0 flex items-end bg-ink/0 p-3 opacity-0 transition-all duration-500 group-hover:bg-ink/45 group-hover:opacity-100">
                    <span className="font-sans text-[10px] uppercase tracking-[0.18em] text-ivory">
                      {p.brandName}
                    </span>
                  </div>
                </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        )}

        {siteConfig.contact.instagram && (
          <div className="mt-10 flex justify-center">
            <a
              href={siteConfig.contact.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep transition-opacity hover:opacity-70"
            >
              <Instagram size={15} strokeWidth={1.4} />
              {t.footer.followUs}
            </a>
          </div>
        )}
      </Container>
    </Section>
  );
}

/* ------------------------------------------------------------- bülleten */

export function NewsletterSection() {
  return (
    <Section tone="cream">
      <Container narrow className="text-center">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-line bg-ivory/60 p-8 shadow-[0_16px_40px_rgba(20,19,15,0.04)] sm:p-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 h-44 w-96 -translate-x-1/2 rounded-full bg-gold/10 blur-3xl"
            />
            <p className="eyebrow mb-5 inline-flex items-center gap-3">
              <span className="rule-gold" />
              {t.sections.newsletterEyebrow}
              <span className="rule-gold" />
            </p>
            <h2 className="text-balance-lux text-[clamp(1.8rem,4vw,3rem)] font-light">
              {t.sections.newsletterTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">
              {t.sections.newsletterSub}
            </p>
            <div className="mx-auto mt-8 max-w-md">
              <NewsletterForm />
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
