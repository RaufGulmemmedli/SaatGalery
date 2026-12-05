import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  PhoneCall,
  Search,
  Send,
  ShoppingBag,
} from "lucide-react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { ProductCard } from "@/components/product/ProductCard";
import { Section, SectionHeader, Container } from "@/components/ui/Section";
import { RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { WatchIllustration } from "@/components/watch/WatchIllustration";
import { siteConfig } from "@/lib/config";
import { CREDIT_TERMS } from "@/lib/credit";
import { t } from "@/lib/i18n";

const DIALS = ["qara", "mavi", "yaşıl", "şampan", "bordo", "ağ"] as const;

/* ------------------------------------------------------------ necə işləyir */

const STEPS = [
  {
    icon: Search,
    title: "Saatı seçin",
    text: "Kataloqda nağd və kredit qiymətinə, aylıq ödənişə baxıb bəyəndiyiniz modeli tapın.",
  },
  {
    icon: ShoppingBag,
    title: "Səbətə əlavə edin",
    text: "Bunun üçün qeydiyyat lazım deyil. Daxil olduqdan sonra da səbətiniz qalır.",
  },
  {
    icon: Send,
    title: "Sorğu göndərin",
    text: "Telefon nömrənizlə daxil olun, məlumatlarınızı yazın və vəsiqənizin hər iki üzünün şəklini əlavə edin.",
  },
  {
    icon: PhoneCall,
    title: "Zəng edirik",
    text: "Əməkdaşımız göstərdiyiniz nömrəyə zəng edir. Sorğunun statusunu hesabınızdan izləyin.",
  },
];

export function HowItWorks() {
  return (
    <Section tone="cream" id="nece-isleyir">
      <Container>
        <SectionHeader eyebrow="4 sadə addım" title="Necə işləyir?" />

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-4 border border-line bg-ivory p-5 lg:flex-col lg:p-7">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/40 text-gold-deep">
                <Icon size={19} strokeWidth={1.4} aria-hidden="true" />
              </span>
              <div>
                <p className="font-sans text-[0.75rem] uppercase tracking-[0.2em] text-gold-deep">
                  Addım {i + 1}
                </p>
                <h3 className="mt-1 text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

/* ----------------------------------------------- kredit şərtləri və lazım olanlar */

const NEEDED = [
  "Adınız və soyadınız",
  "Zəng ediləcək telefon nömrəniz",
  "Ünvanınız",
  "Şəxsiyyət vəsiqənizin ön və arxa üzünün şəkli",
  "İki əlavə əlaqə nömrəsi (məsələn, qohum və ya dost)",
  "Aktiv gecikməniz olub-olmaması barədə cavab",
];

export function CreditInfo() {
  return (
    <Section tone="sand" id="kredit">
      <Container>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <p className="eyebrow mb-4">Kredit</p>
            <h2 className="text-balance-lux text-[clamp(1.9rem,4.2vw,3rem)]">
              Müddəti özünüz seçin
            </h2>
            <ul className="mt-7 grid grid-cols-2 gap-2">
              {CREDIT_TERMS.map((term) => (
                <li key={term} className="border border-line bg-cream py-4 text-center">
                  <span className="block font-display text-3xl font-light tabular-nums">{term}</span>
                  <span className="label-muted">ay</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-muted">
              Kredit qiyməti seçdiyiniz ayların sayına bərabər bölünür. Müddət dəyişəndə ümumi
              kredit qiyməti dəyişmir — yalnız aylıq məbləğ dəyişir. Saytda heç bir ödəniş
              alınmır; sorğu göndərmək kreditin təsdiqləndiyi demək deyil.
            </p>
          </div>

          <div className="border border-line bg-cream p-6 sm:p-8">
            <h3 className="text-2xl">Sorğu üçün nə lazımdır?</h3>
            <ul className="mt-5 flex flex-col gap-3">
              {NEEDED.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-charcoal">
                  <Check
                    size={17}
                    strokeWidth={1.6}
                    className="mt-0.5 shrink-0 text-gold-deep"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
              Məlumatlarınızın necə qorunduğu barədə{" "}
              <Link href="/privacy" className="text-gold-deep underline underline-offset-2">
                Məxfilik siyasəti
              </Link>
              nə baxın.
            </p>
          </div>
        </div>
      </Container>
    </Section>
  );
}

/* ------------------------------------------------- seçilmiş kolleksiyalar */

type CollectionItem = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  imageUrl: string | null;
  _count: { products: number };
};

export function FeaturedCollections({ collections }: { collections: CollectionItem[] }) {
  const visible = collections.filter((c) => c._count.products > 0);
  if (!visible.length) return null;

  return (
    <Section tone="ivory">
      <Container>
        <SectionHeader
          eyebrow={t.sections.collectionsEyebrow}
          title={t.sections.collectionsTitle}
          sub={t.sections.collectionsSub}
          href="/collections"
        />

        <RevealGroup className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {visible.map((c, i) => (
            <RevealItem key={c.id}>
              <Link
                href={`/collections/${c.slug}`}
                className="group block h-full border border-line bg-cream p-2.5 transition-colors duration-500 hover:border-gold/40 sm:p-3.5"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-sand">
                  {c.imageUrl ? (
                    <Image
                      src={c.imageUrl}
                      alt={c.name}
                      fill
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-[1400ms] [transition-timing-function:var(--ease-lux)] group-hover:scale-[1.05]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center p-5 sm:p-9">
                      <WatchIllustration
                        seed={40 + i * 13}
                        uid={`col-${c.slug}`}
                        dialColor={DIALS[i % DIALS.length]}
                        showStrap={false}
                      />
                    </div>
                  )}

                  <span className="absolute bottom-3 right-3 hidden size-9 items-center justify-center rounded-full border border-line-strong bg-cream/90 text-ink opacity-0 transition-opacity duration-500 group-hover:opacity-100 sm:flex">
                    <ArrowUpRight size={15} strokeWidth={1.3} />
                  </span>
                </div>

                <div className="mt-3 px-1">
                  <h3 className="break-words text-lg transition-colors group-hover:text-gold-deep sm:text-xl">
                    {c.name}
                  </h3>
                  {c.tagline && (
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{c.tagline}</p>
                  )}
                  <p className="mt-2 font-sans text-[0.6875rem] uppercase tracking-[0.2em] text-gold-deep">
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

        <RevealGroup className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-4">
          {products.map((p) => (
            <RevealItem key={p.id} className="min-w-0">
              <ProductCard product={p} />
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  );
}

/** Kataloq boşdursa ana səhifədə göstərilir */
export function EmptyCatalog() {
  return (
    <Section tone="ivory">
      <Container narrow className="text-center">
        <h2 className="text-[clamp(1.7rem,4vw,2.6rem)]">Kataloq hazırlanır</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">
          Hazırda saytda saat yoxdur. Tezliklə əlavə olunacaq — sualınız varsa bizə yazın.
        </p>
        <ButtonLink href="/contact" variant="outline" className="mt-7">
          Bizimlə əlaqə
        </ButtonLink>
      </Container>
    </Section>
  );
}

/* -------------------------------------------------------- brend üzrə alış */

type BrandItem = {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  _count: { products: number };
};

export function ShopByBrand({ brands }: { brands: BrandItem[] }) {
  const visible = brands.filter((b) => b._count.products > 0).slice(0, 12);
  if (!visible.length) return null;

  return (
    <Section tone="cream">
      <Container>
        <SectionHeader
          eyebrow={t.sections.brandsEyebrow}
          title="Brend üzrə seçim"
          href="/brands"
        />

        <RevealGroup className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {visible.map((b) => (
            <RevealItem key={b.id} className="min-w-0">
              <Link
                href={`/brands/${b.slug}`}
                className="group flex h-28 flex-col items-center justify-center gap-2 border border-line bg-cream px-3 text-center transition-colors duration-500 hover:border-gold/40 sm:h-36"
              >
                {b.logoUrl ? (
                  <Image
                    src={b.logoUrl}
                    alt={b.name}
                    width={120}
                    height={40}
                    className="h-8 w-auto max-w-full object-contain"
                  />
                ) : (
                  <span className="max-w-full break-words font-display text-lg font-light tracking-wide text-ink transition-colors group-hover:text-gold-deep">
                    {b.name}
                  </span>
                )}
                <span className="font-sans text-[0.6875rem] uppercase tracking-[0.18em] text-muted">
                  {t.brands.products(b._count.products)}
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </Container>
    </Section>
  );
}

/* --------------------------------------------------------- tez-tez soruşulan */

const FAQ = [
  {
    q: "Saat seçmək üçün qeydiyyat lazımdır?",
    a: "Xeyr. Saatlara baxmaq və səbətə əlavə etmək üçün daxil olmaq lazım deyil. Giriş yalnız sorğunu tamamlayanda tələb olunur — telefon nömrəsi və şifrə ilə.",
  },
  {
    q: "Aktiv gecikməm varsa sorğu göndərə bilərəm?",
    a: "Bəli, sorğu qəbul edilir. Formada bu barədə düzgün cavab verin — yekun qərar yoxlanışdan sonra bildirilir.",
  },
  {
    q: "Vəsiqəmin şəklini kim görür?",
    a: "Şəkillər açıq ünvanda saxlanılmır. Onları yalnız səlahiyyətli əməkdaşlar və sorğunuza baxan satıcı görə bilər, hər baxış qeydə alınır.",
  },
  {
    q: "Sorğumun vəziyyətini haradan bilim?",
    a: "“Hesabım” bölməsinə daxil olun — hər sorğunun cari statusu orada göstərilir.",
  },
];

export function Faq() {
  const whatsapp = siteConfig.contact.whatsapp.replace(/\D/g, "");

  return (
    <Section tone="sand" id="suallar">
      <Container>
        <div className="mx-auto max-w-6xl">
        <SectionHeader title="Tez-tez verilən suallar" align="center" />

        <div className="border-t border-line">
          {FAQ.map((item) => (
            <details key={item.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-6 font-sans text-lg text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  size={22}
                  strokeWidth={1.4}
                  className="shrink-0 text-gold-deep transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="pb-6 text-base leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <ButtonLink href="/shop">Saatlara bax</ButtonLink>
          <ButtonLink href="/contact" variant="outline">
            Sual verin
          </ButtonLink>
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-sans text-sm text-gold-deep underline underline-offset-4"
            >
              WhatsApp ilə yazın
            </a>
          )}
        </div>
        </div>
      </Container>
    </Section>
  );
}
