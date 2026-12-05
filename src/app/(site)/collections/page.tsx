import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Watch } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { WatchIllustration } from "@/components/watch/WatchIllustration";
import { getCollections } from "@/lib/queries";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.collections.title,
  description: t.collections.subtitle,
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <>
      <PageHeader
        eyebrow={t.brand.tagline}
        title={t.collections.title}
        sub={t.collections.subtitle}
      />

      <Container className="py-12 sm:py-20">
        {collections.length === 0 ? (
          <EmptyState
            title={t.collections.empty}
            body="Bütün saatlara mağazada baxa bilərsiniz."
            icon={<Watch size={30} strokeWidth={1} />}
            action={
              <ButtonLink href="/shop" variant="outline">
                {t.wishlist.emptyCta}
              </ButtonLink>
            }
          />
        ) : (
          <RevealGroup className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {collections.map((c, i) => (
              <RevealItem key={c.id}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                    {c.imageUrl ? (
                      <Image
                        src={c.imageUrl}
                        alt={c.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-[1400ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-12 transition-transform duration-[1400ms] group-hover:scale-105">
                        <WatchIllustration
                          seed={100 + i * 17}
                          uid={`clist-${c.id}`}
                          dialColor={["qara", "mavi", "yaşıl", "şampan", "bordo"][i % 5]}
                          showStrap={false}
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-5">
                    <h2 className="break-words font-display text-2xl font-light text-ink transition-colors group-hover:text-gold-deep">
                      {c.name}
                    </h2>
                    {c.tagline && <p className="mt-1.5 text-sm text-muted">{c.tagline}</p>}
                    <p className="mt-4 font-sans text-[0.6875rem] uppercase tracking-[0.2em] text-gold-deep">
                      {t.collections.productsIn(c._count.products)}
                    </p>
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
