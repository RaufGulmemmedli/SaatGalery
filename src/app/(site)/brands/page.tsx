import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Watch } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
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

      <Container className="py-12 sm:py-20">
        {brands.length === 0 ? (
          <EmptyState
            title={t.brands.empty}
            body="Brendlər tezliklə burada görünəcək."
            icon={<Watch size={30} strokeWidth={1} />}
            action={
              <ButtonLink href="/" variant="outline">
                {t.nav.home}
              </ButtonLink>
            }
          />
        ) : (
          <RevealGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => (
              <RevealItem key={b.id}>
                <Link
                  href={`/brands/${b.slug}`}
                  className="group flex h-full flex-col gap-4 border border-line bg-ivory p-6 transition-colors duration-500 hover:bg-sand sm:p-8"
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
                      <h2 className="min-w-0 break-words font-display text-2xl font-light text-ink transition-colors group-hover:text-gold-deep">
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

                  <p className="mt-auto pt-4 font-sans text-[0.6875rem] uppercase tracking-[0.2em] text-gold-deep">
                    {t.brands.products(b._count.products)}
                  </p>
                </Link>
              </RevealItem>
            ))}
          </RevealGroup>
        )}
      </Container>
    </>
  );
}
