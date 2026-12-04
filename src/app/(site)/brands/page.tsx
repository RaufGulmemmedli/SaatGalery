import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DemoBadge, EmptyState, PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { getBrandsWithCounts } from "@/lib/queries";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.brands.title,
  description: t.brands.subtitle,
};

export default async function BrandsPage() {
  const brands = await getBrandsWithCounts();

  return (
    <>
      <PageHeader eyebrow={t.brand.tagline} title={t.brands.title} sub={t.brands.subtitle} />

      <Container className="py-14 sm:py-20">
        {brands.length === 0 ? (
          <EmptyState title={t.brands.empty} />
        ) : (
          <RevealGroup className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => (
              <RevealItem key={b.id}>
                <Link
                  href={`/brands/${b.slug}`}
                  className="group flex h-full flex-col gap-4 bg-ivory p-8 transition-colors duration-500 hover:bg-sand"
                >
                  <div className="flex items-start justify-between gap-4">
                    {b.logoUrl ? (
                      <Image
                        src={b.logoUrl}
                        alt={b.name}
                        width={140}
                        height={44}
                        className="h-9 w-auto object-contain opacity-80 transition-opacity group-hover:opacity-100"
                      />
                    ) : (
                      <h2 className="font-display text-2xl font-light text-ink transition-colors group-hover:text-gold-deep">
                        {b.name}
                      </h2>
                    )}
                    <ArrowUpRight
                      size={18}
                      strokeWidth={1.2}
                      className="shrink-0 text-muted transition-all duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold-deep"
                    />
                  </div>

                  {b.country && <p className="label-muted">{b.country}</p>}

                  {b.description && (
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted">
                      {b.description}
                    </p>
                  )}

                  <div className="mt-auto flex items-center gap-3 pt-4">
                    <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-gold-deep">
                      {t.brands.products(b._count.products)}
                    </span>
                    {b.isDemo && <DemoBadge />}
                  </div>
                </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      </Container>
    </>
  );
}
