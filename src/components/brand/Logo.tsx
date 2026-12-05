import Image from "next/image";
import { cn } from "@/lib/utils";
import { brandConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

/**
 * Brend işarəsi.
 *
 * Standart halda tam vektor (şrift asılılığı yoxdur): nazik bezel halqası,
 * 12 saat indeksi və iki əqrəb — qızıl yalnız aksent kimi.
 *
 * Öz loqonuzu qoşmaq üçün iki yol var:
 *   1) `public/brand/logo.svg` faylını əvəzləyin və `.env`-də
 *      NEXT_PUBLIC_LOGO_URL="/brand/logo.svg" yazın;
 *   2) və ya istənilən CDN linkini NEXT_PUBLIC_LOGO_URL-ə verin.
 * Bundan sonra header, footer, admin paneli və OG şəkli avtomatik dəyişir.
 */

type LogoProps = {
  variant?: "full" | "mark" | "stacked";
  className?: string;
  /** Tək işarənin piksel ölçüsü */
  size?: number;
  withTagline?: boolean;
};

function WatchMark({ size = 28, className }: { size?: number; className?: string }) {
  const markers = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {/* bezel */}
      <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle
        cx="24"
        cy="24"
        r="17.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        opacity="0.45"
      />
      {/* saat indeksləri */}
      {markers.map((deg) => {
        const major = deg % 90 === 0;
        return (
          <line
            key={deg}
            x1="24"
            y1={major ? 7.5 : 8.5}
            x2="24"
            y2={major ? 11.5 : 10.8}
            stroke="currentColor"
            strokeWidth={major ? 1.2 : 0.7}
            opacity={major ? 1 : 0.55}
            transform={`rotate(${deg} 24 24)`}
          />
        );
      })}
      {/* əqrəblər — 10:10 */}
      <line
        x1="24"
        y1="24"
        x2="24"
        y2="13"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        transform="rotate(-55 24 24)"
      />
      <line
        x1="24"
        y1="24"
        x2="24"
        y2="15.5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        transform="rotate(55 24 24)"
      />
      <circle cx="24" cy="24" r="1.4" fill="currentColor" />
      {/* taç */}
      <rect x="44.4" y="22.4" width="2.6" height="3.2" rx="0.6" fill="currentColor" />
    </svg>
  );
}

export function Logo({ variant = "full", className, size = 28, withTagline = false }: LogoProps) {
  const custom = brandConfig.logoUrl;

  if (custom) {
    const h = variant === "mark" ? size : Math.round(size * 1.2);
    return (
      <span className={cn("inline-flex items-center", className)}>
        <Image
          src={custom}
          alt={t.brand.name}
          width={Math.round(h * 4.2)}
          height={h}
          priority
          className="h-auto w-auto"
          style={{ maxHeight: h }}
        />
      </span>
    );
  }

  if (variant === "mark") {
    return (
      <span className={cn("inline-flex text-gold-deep", className)} aria-label={t.brand.name}>
        <WatchMark size={size} />
      </span>
    );
  }

  if (variant === "stacked") {
    return (
      <span className={cn("inline-flex flex-col items-center gap-2 text-current", className)}>
        <WatchMark size={size} className="text-gold-deep" />
        <span className="flex flex-col items-center">
          <span
            className="font-display text-[1.05em] font-light uppercase leading-none tracking-[0.3em]"
            style={{ fontSize: size * 0.62 }}
          >
            Saat Gallery
          </span>
          <span className="mt-1.5 text-[0.625rem] uppercase tracking-[0.42em] text-gold-deep">
            {t.brand.tagline}
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-2 text-current sm:gap-3", className)}>
      <WatchMark size={size} className="shrink-0 text-gold-deep" />
      <span className="flex flex-col whitespace-nowrap leading-none">
        <span
          className="font-display font-light uppercase leading-none tracking-[0.18em] sm:tracking-[0.26em]"
          style={{ fontSize: size * 0.56 }}
        >
          Saat Gallery
        </span>
        {withTagline && (
          <span className="mt-1 text-[0.625rem] uppercase tracking-[0.4em] text-gold-deep">
            {t.brand.tagline}
          </span>
        )}
      </span>
    </span>
  );
}

export { WatchMark };
