"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Sparkles, Move3d } from "lucide-react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { WatchMark } from "@/components/brand/Logo";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Price } from "@/components/ui/Primitives";
import { type WatchTheme } from "@/components/brand/Logo3D";
import { t } from "@/lib/i18n";

const Logo3D = dynamic(() => import("@/components/brand/Logo3D"), { ssr: false });

const STEPS = [
  {
    title: t.sections.showcaseStep1,
    text: t.sections.showcaseStep1Text,
    badge: "01 / Korpus & Bezel",
  },
  {
    title: t.sections.showcaseStep2,
    text: t.sections.showcaseStep2Text,
    badge: "02 / Haute Horlogerie Dial",
  },
  {
    title: t.sections.showcaseStep3,
    text: t.sections.showcaseStep3Text,
    badge: "03 / İsveçrə Avtomatik Kalibr",
  },
];

const THEME_OPTIONS: { id: WatchTheme; label: string; colorDot: string }[] = [
  { id: "royal-gold", label: "Royal 18K Qızıl", colorDot: "bg-[#d8b374]" },
  { id: "midnight-emerald", label: "Polad & Zümrüd", colorDot: "bg-[#0b2e22]" },
  { id: "obsidian-rose", label: "Obsidian & Rose", colorDot: "bg-[#c9856f]" },
];

/**
 * Apple & Haute Horlogerie üslubunda kinematik 3D saat təqdimatı.
 */
export function CinematicShowcase({ products }: { products: ProductCardData[] }) {
  const progressRef = useRef(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const outroRef = useRef<HTMLDivElement>(null);

  const [enhanced, setEnhanced] = useState(false);
  const [activeTheme, setActiveTheme] = useState<WatchTheme>("royal-gold");

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnhanced(wide.matches && !reduced.matches);
    update();
    wide.addEventListener("change", update);
    reduced.addEventListener("change", update);
    return () => {
      wide.removeEventListener("change", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  useLayoutEffect(() => {
    if (!enhanced || !rootRef.current) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const steps = stepRefs.current.filter(Boolean) as HTMLDivElement[];

      gsap.set(steps, { opacity: 0, y: 30 });
      gsap.set(outroRef.current, { opacity: 0, y: 40, pointerEvents: "none" });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "+=340%",
          pin: stageRef.current,
          pinSpacing: true,
          scrub: 0.85,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progressRef.current = self.progress;
          },
        },
      });

      // 1. Giriş
      tl.fromTo(
        visualRef.current,
        { scale: 0.86, opacity: 0.4 },
        { scale: 1, opacity: 1, duration: 1 },
        0,
      ).to(headingRef.current, { opacity: 0, y: -40, duration: 0.6 }, 0.55);

      // 2. Detal 1
      tl.to(visualRef.current, { scale: 1.12, duration: 1 }, 1)
        .to(steps[0], { opacity: 1, y: 0, duration: 0.35 }, 1.05)
        .to(steps[0], { opacity: 0, y: -20, duration: 0.3 }, 1.75);

      // 3. Detal 2
      tl.to(visualRef.current, { scale: 1.2, duration: 1 }, 2)
        .to(steps[1], { opacity: 1, y: 0, duration: 0.35 }, 2.05)
        .to(steps[1], { opacity: 0, y: -20, duration: 0.3 }, 2.75);

      // 4. Detal 3 və Sonluq
      tl.to(visualRef.current, { scale: 1.08, duration: 1 }, 3)
        .to(steps[2], { opacity: 1, y: 0, duration: 0.3 }, 3.05)
        .to(steps[2], { opacity: 0, y: -20, duration: 0.25 }, 3.6)
        .to(visualRef.current, { opacity: 0.12, scale: 0.94, duration: 0.55 }, 3.6)
        .to(outroRef.current, { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.55 }, 3.65);
    }, rootRef);

    return () => ctx.revert();
  }, [enhanced]);

  /* --------------------------- sadə (mobil) variant --------------------------- */
  if (!enhanced) {
    return (
      <section
        className="grain relative overflow-hidden bg-sand py-24 sm:py-28"
        aria-label={t.sections.showcaseTitle}
      >
        <div className="container-lux">
          <div className="mx-auto max-w-xl text-center">
            <span className="eyebrow mb-4 inline-flex items-center gap-2">
              <Sparkles size={13} className="text-gold" />
              {t.sections.showcaseEyebrow}
            </span>
            <h2 className="text-[clamp(2.2rem,6vw,3.2rem)] font-light leading-tight">
              {t.sections.showcaseTitle}
            </h2>
            <p className="mx-auto mt-4 text-sm text-muted">{t.sections.showcaseSub}</p>
          </div>

          <div className="mx-auto mt-12 flex w-[64vw] max-w-[280px] justify-center text-gold">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-gold/10 blur-2xl" />
              <WatchMark size={250} className="relative animate-[spin_32s_linear_infinite]" />
            </div>
          </div>

          <ul className="mx-auto mt-14 flex max-w-lg flex-col gap-6">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className="group relative flex gap-5 border border-line bg-cream/70 p-5 backdrop-blur-sm transition-all duration-300 hover:border-gold/40 hover:bg-cream"
              >
                <span className="font-sans text-xs font-semibold tabular-nums text-gold-deep">
                  0{i + 1}
                </span>
                <div>
                  <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-gold-deep">
                    {s.badge}
                  </span>
                  <p className="mt-1 font-display text-lg font-light text-ink">{s.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-12 flex justify-center">
            <ButtonLink href="/shop" variant="gold">
              {t.hero.ctaPrimary}
            </ButtonLink>
          </div>
        </div>
      </section>
    );
  }

  /* ----------------------------- kinematik variant ----------------------------- */
  return (
    <div ref={rootRef} className="relative bg-sand">
      <div
        ref={stageRef}
        className="grain relative flex h-[100svh] items-center justify-center overflow-hidden bg-sand"
      >
        {/* Yumşaq studiya işığı və mərkəzi radial işıqlanma */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[100vmin] w-[100vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(247,243,235,0.7) 45%, rgba(239,234,225,0) 70%)",
          }}
        />

        {/* Başlıq qatı */}
        <div
          ref={headingRef}
          className="pointer-events-none absolute left-0 right-0 top-[11vh] z-20 text-center"
        >
          <span className="eyebrow mb-3 inline-flex items-center gap-2">
            <Sparkles size={13} className="text-gold" />
            {t.sections.showcaseEyebrow}
          </span>
          <h2 className="text-[clamp(2.4rem,4.6vw,3.8rem)] font-light tracking-tight">
            {t.sections.showcaseTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[15px] text-muted">{t.sections.showcaseSub}</p>
        </div>

        {/* İnteraktiv Material / Tema Seçicisi Kapsulu */}
        <div className="absolute right-8 top-8 z-30 flex items-center gap-2 rounded-full border border-line bg-cream/80 p-1.5 shadow-sm backdrop-blur-md">
          <span className="hidden pl-2 text-[10px] font-medium uppercase tracking-[0.2em] text-muted sm:inline-block">
            Kalibr:
          </span>
          {THEME_OPTIONS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTheme(item.id)}
              className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-300 ${
                activeTheme === item.id
                  ? "bg-ink text-ivory shadow-sm"
                  : "text-muted hover:text-ink hover:bg-black/5"
              }`}
            >
              <span className={`inline-block size-2 rounded-full ${item.colorDot}`} />
              <span className="text-[11px]">{item.label}</span>
            </button>
          ))}
        </div>

        {/* 360° Sərbəst İdarəetmə Göstəricisi */}
        <div className="pointer-events-none absolute left-8 top-8 z-20 flex items-center gap-2 rounded-full border border-line/60 bg-cream/70 px-3.5 py-1.5 backdrop-blur-md">
          <Move3d size={14} className="text-gold-deep animate-pulse" />
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">
            360° Tutub Fırladın
          </span>
        </div>

        {/* Əsas 3D Saat Modeli */}
        <div ref={visualRef} className="relative z-10 h-[82vh] w-full will-change-transform">
          <Logo3D
            progressRef={progressRef}
            className="h-full w-full"
            activeTheme={activeTheme}
          />
        </div>

        {/* Detal İzahları (Steps) */}
        {STEPS.map((s, i) => (
          <div
            key={s.title}
            ref={(el) => {
              stepRefs.current[i] = el;
            }}
            className="pointer-events-none absolute bottom-[8vh] left-0 right-0 z-20 px-8 text-center"
          >
            <div className="mx-auto inline-block rounded-2xl border border-line bg-cream/85 px-6 py-4 shadow-[0_12px_32px_rgba(20,19,15,0.06)] backdrop-blur-md">
              <p className="font-sans text-[10px] uppercase tracking-[0.28em] text-gold-deep">
                {s.badge}
              </p>
              <p className="mt-1 font-display text-xl font-light text-ink sm:text-2xl">
                {s.title}
              </p>
              <p className="mt-1.5 max-w-md text-sm text-muted">
                {s.text}
              </p>
            </div>
          </div>
        ))}

        {/* Kolleksiyaya Keçid (Outro) */}
        <div
          ref={outroRef}
          className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-sand/90 px-8 backdrop-blur-md"
        >
          <span className="eyebrow mb-3">{t.sections.bestsellersEyebrow}</span>
          <h3 className="text-center text-[clamp(2.2rem,4vw,3.2rem)] font-light">
            {t.sections.collectionsTitle}
          </h3>
          <p className="mt-3 max-w-md text-center text-sm text-muted">
            İsveçrə saatqayırma ənənəsi ilə yaradılmış eksklüziv kolleksiyanı kəşf edin.
          </p>

          {products.length > 0 && (
            <ul className="mt-10 grid w-full max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3">
              {products.slice(0, 3).map((p) => (
                <li key={p.slug} className="group">
                  <Link
                    href={`/product/${p.slug}`}
                    className="block rounded-lg border border-line bg-cream p-4 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-xl hover:border-gold/50"
                  >
                    <div className="frame-product relative overflow-hidden rounded">
                      <ProductImage
                        src={p.image}
                        alt={`${p.brandName} ${p.model}`}
                        dialColor={p.dialColor}
                        caseMaterial={p.caseMaterial}
                        seed={seedFromSlug(p.slug)}
                        sizes="30vw"
                        className="transition-transform duration-1000 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-4">
                      <p className="label-muted">{p.brandName}</p>
                      <p className="mt-1 font-display text-lg font-light text-ink transition-colors group-hover:text-gold-deep">
                        {p.model}
                      </p>
                      <Price
                        priceQepik={p.priceQepik}
                        oldPriceQepik={p.oldPriceQepik}
                        size="sm"
                        className="mt-2"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-10 flex gap-4">
            <ButtonLink href="/shop" variant="gold" size="lg">
              {t.hero.ctaPrimary}
            </ButtonLink>
            <ButtonLink href="/collections" variant="outline" size="lg">
              Bütün Kolleksiyalar
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
