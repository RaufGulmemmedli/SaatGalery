"use client";

import Image from "next/image";
import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowDown } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { RevealLine } from "@/components/ui/Reveal";
import { WatchIllustration } from "@/components/watch/WatchIllustration";
import { heroConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export type HeroBanner = {
  title: string | null;
  subtitle: string | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
};

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero({ banner }: { banner?: HeroBanner | null }) {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const visualScale = useTransform(scrollYProgress, [0, 1], [1, 1.14]);
  const visualY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  // siçan parallaksı
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 55, damping: 20, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 55, damping: 20, mass: 0.6 });

  function onMouseMove(e: React.MouseEvent<HTMLElement>) {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - rect.left) / rect.width - 0.5) * 18);
    py.set(((e.clientY - rect.top) / rect.height - 0.5) * 14);
  }

  const photo = banner?.imageUrl?.trim() || heroConfig.imageUrl;
  const headline = banner?.title?.trim() || t.hero.headline;
  const sub = banner?.subtitle?.trim() || t.hero.sub;
  const ctaLabel = banner?.ctaLabel?.trim() || t.hero.ctaPrimary;
  const ctaHref = banner?.ctaHref?.trim() || "/shop";

  /**
   * Fotoşəkil varsa: tam enli şəkil + üstündə mətn (bütün ölçülərdə).
   * Fotoşəkil yoxdursa: mobildə saat yuxarıda, mətn aşağıda (üst-üstə düşmür);
   * lg-dən yuxarı yenə tam enli kompozisiya.
   */
  const overlayAlways = Boolean(photo);

  return (
    <section
      ref={sectionRef}
      onMouseMove={onMouseMove}
      className="relative flex min-h-[92svh] flex-col justify-end overflow-hidden bg-sand"
      aria-label={headline}
    >
      {/* ———————————————— vizual ———————————————— */}
      <motion.div
        className={cn(
          "relative z-0 w-full",
          overlayAlways
            ? "absolute inset-0"
            : "mt-24 h-[40vh] shrink-0 sm:mt-28 sm:h-[46vh] lg:absolute lg:inset-0 lg:mt-0 lg:h-full",
        )}
        style={reduced ? undefined : { scale: visualScale, y: visualY }}
      >
        {photo ? (
          <Image
            src={photo}
            alt={headline}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        ) : (
          <HeroCanvas parallaxX={sx} parallaxY={sy} reduced={Boolean(reduced)} />
        )}
      </motion.div>

      {/* mətn oxunaqlılığı üçün yumşaq keçid */}
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-0 z-[1]", !overlayAlways && "hidden lg:block")}
        style={{
          background: overlayAlways
            ? "linear-gradient(to top, rgba(20,19,15,0.76) 0%, rgba(20,19,15,0.34) 40%, rgba(20,19,15,0.05) 72%)"
            : "linear-gradient(to top, rgba(247,245,240,0.97) 0%, rgba(247,245,240,0.82) 24%, rgba(247,245,240,0.25) 46%, rgba(247,245,240,0) 68%)",
        }}
      />

      {/* ———————————————— mətn ———————————————— */}
      <motion.div
        className={cn(
          "container-lux relative z-10",
          overlayAlways ? "pb-20 pt-40 sm:pb-24 lg:pb-28" : "pb-16 pt-8 sm:pb-20 lg:pb-28 lg:pt-40",
        )}
        style={reduced ? undefined : { y: textY, opacity: textOpacity }}
      >
        <div className={cn("max-w-2xl", overlayAlways ? "text-ivory" : "text-ink")}>
          <motion.p
            className={cn(
              "mb-6 flex items-center gap-3 font-sans text-[11px] font-medium uppercase tracking-[0.28em]",
              overlayAlways ? "text-gold-soft" : "text-gold-deep",
            )}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.15 }}
          >
            <span
              className={cn("inline-block h-px w-10", overlayAlways ? "bg-gold-soft" : "bg-gold")}
            />
            {t.brand.tagline}
          </motion.p>

          <h1
            className={cn(
              "text-[clamp(2.8rem,7.6vw,6rem)] leading-[0.96]",
              overlayAlways && "text-ivory",
            )}
          >
            <RevealLine delay={0.2}>{headline}</RevealLine>
          </h1>

          <motion.p
            className={cn(
              "mt-7 max-w-md text-[15px] leading-relaxed sm:text-base",
              overlayAlways ? "text-ivory/85" : "text-muted",
            )}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.55, ease: EASE }}
          >
            {sub}
          </motion.p>

          <motion.div
            className="mt-10 flex flex-wrap items-center gap-5 sm:gap-8"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.72, ease: EASE }}
          >
            <ButtonLink
              href={ctaHref}
              size="lg"
              className={overlayAlways ? "bg-ivory text-ink hover:bg-gold-soft" : undefined}
            >
              {ctaLabel}
            </ButtonLink>
            <ButtonLink
              href="/about"
              variant="ghost"
              size="lg"
              className={cn("px-0", overlayAlways && "text-ivory hover:text-gold-soft")}
            >
              <span className="link-underline">{t.hero.ctaSecondary}</span>
            </ButtonLink>
          </motion.div>
        </div>
      </motion.div>

      {/* sürüşdürmə işarəsi */}
      <motion.div
        className="absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 sm:block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.3 }}
      >
        <motion.span
          className={cn(
            "flex flex-col items-center gap-2 font-sans text-[9px] uppercase tracking-[0.3em]",
            overlayAlways ? "text-ivory/70" : "text-muted",
          )}
          animate={reduced ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          {t.hero.scrollHint}
          <ArrowDown
            size={13}
            strokeWidth={1.2}
            className={overlayAlways ? "text-gold-soft" : "text-gold-deep"}
          />
        </motion.span>
      </motion.div>
    </section>
  );
}

/**
 * Real fotoşəkil verilməyəndə istifadə olunan hero kətanı.
 * Bu, fotoşəkil DEYİL — işıqlı studiya fonunda vektor saat təqdimatıdır.
 * `.env`-də NEXT_PUBLIC_HERO_IMAGE_URL (və ya admin → Banner → HERO) təyin
 * ediləndə avtomatik real şəkillə əvəz olunur.
 */
function HeroCanvas({
  parallaxX,
  parallaxY,
  reduced,
}: {
  parallaxX: ReturnType<typeof useSpring>;
  parallaxY: ReturnType<typeof useSpring>;
  reduced: boolean;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* İşıqlı lüks studiya fonu */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 20%, #ffffff 0%, #f7f3eb 38%, #eae2d4 75%, #dfd5c4 100%)",
        }}
      />

      {/* Konsentrik dekorativ lüks halqalar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[75vmin] w-[75vmin] -translate-x-1/2 -translate-y-[52%] rounded-full border border-gold/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[95vmin] w-[95vmin] -translate-x-1/2 -translate-y-[52%] rounded-full border border-gold/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[115vmin] w-[115vmin] -translate-x-1/2 -translate-y-[52%] rounded-full border border-dashed border-gold/10"
      />

      {/* Zərif yan spesifikasiyalar (yalnız geniş ekranda) */}
      <div className="pointer-events-none absolute right-[10%] top-[34%] z-0 hidden flex-col items-start gap-1 font-sans text-xs xl:flex">
        <span className="text-[10px] uppercase tracking-[0.25em] text-gold-deep font-semibold">
          Kalibr 3235
        </span>
        <span className="font-display text-sm text-ink/75">
          Avtomatik İsveçrə Mexanizmi
        </span>
        <span className="text-[10px] tracking-wider text-muted">
          70 saatlıq güc ehtiyatı
        </span>
      </div>

      <div className="pointer-events-none absolute left-[8%] top-[42%] z-0 hidden flex-col items-start gap-1 font-sans text-xs xl:flex">
        <span className="text-[10px] uppercase tracking-[0.25em] text-gold-deep font-semibold">
          Sapfir Kristal
        </span>
        <span className="font-display text-sm text-ink/75">
          İkiqat Əks-Olunmayan Örtük
        </span>
        <span className="text-[10px] tracking-wider text-muted">
          300 metr suya davamlılıq
        </span>
      </div>

      {/* yumşaq kölgə ləkəsi */}
      <div
        aria-hidden="true"
        className="absolute bottom-[8%] left-1/2 h-[9%] w-[58%] -translate-x-1/2 rounded-[50%] blur-2xl lg:bottom-[20%] lg:w-[34%]"
        style={{ background: "rgba(20,19,15,0.18)" }}
      />

      <motion.div
        className="absolute inset-x-0 top-1/2 mx-auto h-[86%] w-auto max-w-[46vmin] -translate-y-1/2 lg:h-[78%] lg:max-w-[52vmin] lg:-translate-y-[54%]"
        style={reduced ? undefined : { x: parallaxX, y: parallaxY }}
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, delay: 0.05, ease: EASE }}
      >
        <WatchIllustration
          tone="steel"
          dialColor="ağ"
          seed={11}
          uid="hero"
          className="drop-shadow-[0_28px_48px_rgba(20,19,15,0.22)]"
        />
      </motion.div>
    </div>
  );
}
