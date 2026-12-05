import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { WatchIllustration } from "@/components/watch/WatchIllustration";
import { heroConfig } from "@/lib/config";
import { CREDIT_TERMS } from "@/lib/credit";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export type HeroBanner = {
  title: string | null;
  subtitle: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
};

const DEFAULT_SUB =
  "Bəyəndiyiniz saatı seçin və onlayn kredit sorğusu göndərin. Əməkdaşımız sizə zəng edəcək.";

/**
 * Ana səhifənin giriş hissəsi. Bilərəkdən sadədir (server komponenti): telefonda
 * mətn və düymələr dərhal, sürüşdürmədən görünür.
 *
 * Fotoşəkil varsa (admin → Banner → HERO və ya NEXT_PUBLIC_HERO_IMAGE_URL) tam
 * enli fon olur; yoxdursa neytral vektor saat təqdimatı göstərilir.
 */
export function Hero({ banner }: { banner?: HeroBanner | null }) {
  const photo = banner?.imageUrl?.trim() || heroConfig.imageUrl;
  const headline = banner?.title?.trim() || "Saatı seçin, kreditlə sorğu göndərin";
  const sub = banner?.subtitle?.trim() || DEFAULT_SUB;
  const ctaLabel = banner?.ctaLabel?.trim() || "Saatlara bax";
  const ctaHref = banner?.ctaHref?.trim() || "/shop";
  const onPhoto = Boolean(photo);

  return (
    <section
      className={cn(
        "relative overflow-hidden bg-sand pt-20 sm:pt-24",
        onPhoto && "flex min-h-[80svh] flex-col justify-end",
      )}
    >
      {photo && (
        <>
          <Image src={photo} alt="" fill priority sizes="100vw" className="object-cover object-center" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/50 to-ink/10"
          />
        </>
      )}

      <div
        className={cn(
          "container-lux relative grid items-center gap-8",
          onPhoto ? "pb-12 pt-24 sm:pb-16" : "pb-12 pt-10 sm:pb-16 lg:grid-cols-2 lg:py-20",
        )}
      >
        <div className={cn("max-w-2xl", onPhoto ? "text-ivory" : "text-ink")}>
          <p
            className={cn(
              "mb-5 flex items-center gap-3 font-sans text-[0.75rem] font-medium uppercase tracking-[0.24em]",
              onPhoto ? "text-gold-soft" : "text-gold-deep",
            )}
          >
            <span className={cn("inline-block h-px w-10", onPhoto ? "bg-gold-soft" : "bg-gold")} />
            {t.brand.name}
          </p>

          <h1
            className={cn(
              "text-balance-lux break-words text-[clamp(2.3rem,6.4vw,4.8rem)] leading-[1.04]",
              onPhoto && "text-ivory",
            )}
          >
            {headline}
          </h1>

          <p
            className={cn(
              "mt-5 max-w-md text-[0.9375rem] leading-relaxed sm:text-base",
              onPhoto ? "text-ivory/85" : "text-muted",
            )}
          >
            {sub}
          </p>

          <p className="mt-6 flex flex-wrap items-center gap-2 font-sans text-sm">
            {CREDIT_TERMS.map((term) => (
              <span
                key={term}
                className={cn(
                  "border px-3 py-1.5 tabular-nums",
                  onPhoto ? "border-ivory/40 text-ivory" : "border-line-strong bg-cream text-ink",
                )}
              >
                {term} ay
              </span>
            ))}
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <ButtonLink
              href={ctaHref}
              size="lg"
              className={onPhoto ? "bg-ivory text-ink hover:bg-gold-soft" : undefined}
            >
              {ctaLabel}
            </ButtonLink>
            <ButtonLink
              href="/#nece-isleyir"
              variant="outline"
              size="lg"
              className={onPhoto ? "border-ivory/50 text-ivory hover:border-gold-soft hover:text-gold-soft" : undefined}
            >
              Necə işləyir?
            </ButtonLink>
          </div>
        </div>

        {!photo && (
          <div
            aria-hidden="true"
            className="mx-auto h-64 w-full max-w-xs sm:h-80 lg:h-[30rem] lg:max-w-md"
          >
            <WatchIllustration
              tone="steel"
              dialColor="ağ"
              seed={11}
              uid="hero"
              className="mx-auto h-full w-full drop-shadow-[0_24px_40px_rgba(20,19,15,0.2)]"
            />
          </div>
        )}
      </div>
    </section>
  );
}
