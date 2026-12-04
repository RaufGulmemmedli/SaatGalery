"use client";

import { useState } from "react";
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

  const current = list[Math.min(active, list.length - 1)];
  const canZoom = Boolean(current.url);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!canZoom) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setOrigin(`${x}% ${y}%`);
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row-reverse lg:gap-6">
      {/* əsas şəkil */}
      <div
        className="relative aspect-[4/5] flex-1 overflow-hidden bg-sand"
        onMouseEnter={() => canZoom && setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={onMove}
      >
        <div
          className="absolute inset-0 transition-transform duration-500 [transition-timing-function:var(--ease-lux)]"
          style={{ transform: zoom ? "scale(1.9)" : "scale(1)", transformOrigin: origin }}
        >
          <ProductImage
            src={current.url}
            alt={current.alt ?? title}
            dialColor={dialColor}
            caseMaterial={caseMaterial}
            seed={seed + active}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>

        {canZoom && (
          <p className="pointer-events-none absolute bottom-3 left-3 font-sans text-[10px] uppercase tracking-[0.18em] text-muted opacity-0 transition-opacity duration-300 lg:opacity-100">
            {t.product.zoomHint}
          </p>
        )}
      </div>

      {/* miniatürlər */}
      {list.length > 1 && (
        <ul
          className="flex gap-3 overflow-x-auto lg:w-20 lg:flex-col lg:overflow-visible"
          aria-label={t.product.gallery}
        >
          {list.map((img, i) => (
            <li key={`${img.url ?? "v"}-${i}`} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-current={i === active}
                aria-label={`${t.product.gallery} ${i + 1}`}
                className={cn(
                  "relative block h-20 w-16 overflow-hidden border bg-sand transition-colors duration-300 lg:h-24 lg:w-20",
                  i === active ? "border-gold" : "border-line hover:border-line-strong",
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
