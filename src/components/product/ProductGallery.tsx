"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ProductImage } from "./ProductImage";
import { t } from "@/lib/i18n";

type GalleryImage = { url: string | null; alt: string | null };

export function ProductGallery({
  images,
  title,
  dialColor,
  caseMaterial,
  seed,
}: {
  images: GalleryImage[];
  title: string;
  dialColor?: string | null;
  caseMaterial?: string | null;
  seed: number;
}) {
  const list: GalleryImage[] = images.length ? images : [{ url: null, alt: null }];
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const touchX = useRef<number | null>(null);

  const index = Math.min(active, list.length - 1);
  const current = list[index];
  const canZoom = Boolean(current.url);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!canZoom || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${x}% ${y}%`);
  }

  /** Telefonda barmaqla şəkillər arasında keçid */
  function onTouchEnd(e: React.TouchEvent) {
    const start = touchX.current;
    touchX.current = null;
    if (start === null || list.length < 2) return;
    const delta = e.changedTouches[0].clientX - start;
    if (Math.abs(delta) < 40) return;
    setActive((index + (delta < 0 ? 1 : -1) + list.length) % list.length);
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:flex-row-reverse lg:items-start lg:justify-center lg:gap-6">
      {/* əsas şəkil */}
      <div
        className="relative aspect-[4/5] w-full touch-pan-y overflow-hidden bg-sand lg:max-w-[max(24rem,calc((100vh-11rem)*0.8))] lg:flex-1"
        // Yaxınlaşdırma yalnız siçanla — toxunuş ekranında "ilişib qalmasın".
        onPointerEnter={(e) => e.pointerType === "mouse" && canZoom && setZoom(true)}
        onPointerLeave={() => setZoom(false)}
        onPointerMove={onMove}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <div
          className="absolute inset-0 transition-transform duration-500 [transition-timing-function:var(--ease-lux)]"
          style={{ transform: zoom ? "scale(1.9)" : "scale(1)", transformOrigin: origin }}
        >
          <ProductImage
            key={index}
            src={current.url}
            alt={current.alt ?? title}
            dialColor={dialColor}
            caseMaterial={caseMaterial}
            seed={seed + index}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>

        {canZoom && (
          <p className="pointer-events-none absolute bottom-3 left-3 right-20 hidden font-sans text-[0.6875rem] uppercase tracking-[0.18em] text-muted lg:block">
            {t.product.zoomHint}
          </p>
        )}

        {list.length > 1 && (
          <p className="pointer-events-none absolute bottom-3 right-3 bg-cream/85 px-2 py-1 font-sans text-[0.75rem] tabular-nums text-ink">
            {index + 1} / {list.length}
          </p>
        )}
      </div>

      {/* miniatürlər */}
      {list.length > 1 && (
        <ul
          className="flex gap-3 overflow-x-auto pb-1 lg:w-20 lg:shrink-0 lg:flex-col lg:overflow-visible lg:pb-0"
          aria-label={t.product.gallery}
        >
          {list.map((img, i) => (
            <li key={`${img.url ?? "v"}-${i}`} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={i === index}
                aria-label={`${t.product.gallery} ${i + 1}`}
                className={cn(
                  "relative block h-20 w-16 overflow-hidden border bg-sand transition-colors duration-300 lg:h-24 lg:w-20",
                  i === index ? "border-gold" : "border-line hover:border-line-strong",
                )}
              >
                <ProductImage
                  src={img.url}
                  alt={img.alt ?? `${title} ${i + 1}`}
                  dialColor={dialColor}
                  caseMaterial={caseMaterial}
                  seed={seed + i}
                  sizes="80px"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
