import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Vektor saat təqdimatı.
 *
 * Bu, FOTOŞƏKİL DEYİL — şəkli yüklənməmiş məhsullar və boş vəziyyətlər üçün
 * neytral, markasız illüstrasiyadır.
 * Real məhsul fotoşəkilləri admin paneldən yüklənən kimi bu komponent
 * avtomatik əvəzlənir (bax: components/product/ProductImage.tsx).
 */

export type CaseTone = "steel" | "gold" | "black";

const CASE_TONES: Record<CaseTone, { base: string; light: string; dark: string }> = {
  steel: { base: "#9aa0a6", light: "#e2e5e8", dark: "#4a4f55" },
  gold: { base: "#c6a775", light: "#e8d4ad", dark: "#7d6540" },
  black: { base: "#3a3a3a", light: "#6d6d6d", dark: "#141414" },
};

/** Siferblat rəngi adını hex-ə çevirir; tanımadığını tünd boz edir. */
export function dialColorToHex(name: string | null | undefined): string {
  if (!name) return "#15181c";
  const n = name.toLowerCase();
  const map: Record<string, string> = {
    qara: "#101215",
    black: "#101215",
    ag: "#eceae5",
    ağ: "#eceae5",
    white: "#eceae5",
    gumusu: "#c9ccd1",
    gümüşü: "#c9ccd1",
    silver: "#c9ccd1",
    mavi: "#15243f",
    blue: "#15243f",
    yasil: "#13301f",
    yaşıl: "#13301f",
    green: "#13301f",
    qehveyi: "#2a1d14",
    qəhvəyi: "#2a1d14",
    brown: "#2a1d14",
    sampan: "#d8c2a0",
    şampan: "#d8c2a0",
    champagne: "#d8c2a0",
    bordo: "#2e1116",
    burgundy: "#2e1116",
    antrasit: "#1b1d20",
    grafit: "#1b1d20",
  };
  return map[n] ?? "#15181c";
}

export function caseToneFor(material: string | null | undefined): CaseTone {
  if (!material) return "steel";
  const m = material.toLowerCase();
  if (m.includes("qızıl") || m.includes("qizil") || m.includes("gold") || m.includes("bronz"))
    return "gold";
  if (m.includes("qara") || m.includes("black") || m.includes("dlc") || m.includes("pvd"))
    return "black";
  return "steel";
}

type Props = {
  dialColor?: string | null;
  caseMaterial?: string | null;
  tone?: CaseTone;
  className?: string;
  /** Hər saat üçün fərqli əqrəb mövqeyi — eyni görünməsinlər */
  seed?: number;
  showStrap?: boolean;
  /** Unikal gradient id-ləri üçün prefiks (eyni səhifədə bir neçə saat) */
  uid?: string;
};

export function WatchIllustration({
  dialColor,
  caseMaterial,
  tone,
  className,
  seed = 0,
  showStrap = true,
  uid,
}: Props) {
  // Eyni səhifədə iki nüsxə olanda gradient id-ləri toqquşmasın
  const autoId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const resolvedTone = tone ?? caseToneFor(caseMaterial);
  const metal = CASE_TONES[resolvedTone];
  const dial = dialColorToHex(dialColor);
  const isLightDial = ["#eceae5", "#c9ccd1", "#d8c2a0"].includes(dial);
  const ink = isLightDial ? "#1a1a1a" : "#efece6";
  const id = uid ?? `w${seed}-${autoId}`;

  // 10:09:35 ətrafında kiçik variasiya — kataloqda eynilik olmasın
  const hourDeg = -56 + ((seed * 7) % 9);
  const minuteDeg = 54 + ((seed * 11) % 11);
  const secondDeg = ((seed * 37) % 360) - 180;

  const indices = Array.from({ length: 12 }, (_, i) => i * 30);
  const minuteTicks = Array.from({ length: 60 }, (_, i) => i * 6);

  return (
    <svg
      viewBox="0 0 300 400"
      className={cn("h-full w-full", className)}
      role="img"
      aria-label="Saat illüstrasiyası"
    >
      <defs>
        <linearGradient id={`${id}-case`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={metal.light} />
          <stop offset="38%" stopColor={metal.base} />
          <stop offset="62%" stopColor={metal.dark} />
          <stop offset="100%" stopColor={metal.base} />
        </linearGradient>
        <linearGradient id={`${id}-bezel`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor={metal.dark} />
          <stop offset="45%" stopColor={metal.light} />
          <stop offset="100%" stopColor={metal.base} />
        </linearGradient>
        <radialGradient id={`${id}-dial`} cx="0.38" cy="0.3" r="0.85">
          <stop offset="0%" stopColor={dial} stopOpacity="1" />
          <stop offset="55%" stopColor={dial} stopOpacity="1" />
          <stop offset="100%" stopColor="#000000" stopOpacity={isLightDial ? "0.18" : "0.55"} />
        </radialGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.20" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-strap`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#15161a" />
          <stop offset="48%" stopColor="#2b2d33" />
          <stop offset="100%" stopColor="#15161a" />
        </linearGradient>
      </defs>

      {showStrap && (
        <>
          {/* yuxarı qayış */}
          <path
            d="M112 86 L112 14 Q150 2 188 14 L188 86 Z"
            fill={`url(#${id}-strap)`}
            stroke="#000"
            strokeOpacity="0.5"
            strokeWidth="0.8"
          />
          <path d="M120 24 L180 24 M120 44 L180 44 M120 64 L180 64" stroke="#000" strokeOpacity="0.35" strokeWidth="0.8" />
          {/* aşağı qayış */}
          <path
            d="M112 314 L112 386 Q150 398 188 386 L188 314 Z"
            fill={`url(#${id}-strap)`}
            stroke="#000"
            strokeOpacity="0.5"
            strokeWidth="0.8"
          />
          <path d="M120 336 L180 336 M120 356 L180 356 M120 376 L180 376" stroke="#000" strokeOpacity="0.35" strokeWidth="0.8" />
        </>
      )}

      {/* lug-lar */}
      <path d="M106 112 L106 88 Q110 78 122 76 L128 96 Z" fill={`url(#${id}-case)`} />
      <path d="M194 112 L194 88 Q190 78 178 76 L172 96 Z" fill={`url(#${id}-case)`} />
      <path d="M106 288 L106 312 Q110 322 122 324 L128 304 Z" fill={`url(#${id}-case)`} />
      <path d="M194 288 L194 312 Q190 322 178 324 L172 304 Z" fill={`url(#${id}-case)`} />

      {/* taç */}
      <rect x="236" y="190" width="14" height="20" rx="2.5" fill={`url(#${id}-case)`} />
      <path d="M237 192 L249 192 M237 196 L249 196 M237 200 L249 200 M237 204 L249 204" stroke={metal.dark} strokeWidth="0.9" />
      <rect x="232" y="192" width="6" height="16" rx="1.5" fill={metal.dark} />

      {/* korpus */}
      <circle cx="150" cy="200" r="94" fill={`url(#${id}-case)`} />
      <circle cx="150" cy="200" r="94" fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth="1" />
      {/* bezel */}
      <circle cx="150" cy="200" r="86" fill={`url(#${id}-bezel)`} />
      <circle cx="150" cy="200" r="78" fill="none" stroke={metal.dark} strokeWidth="1.5" opacity="0.6" />

      {/* siferblat */}
      <circle cx="150" cy="200" r="76" fill={`url(#${id}-dial)`} />

      {/* dəqiqə şkalası */}
      <g opacity="0.55">
        {minuteTicks.map((deg) => (
          <line
            key={deg}
            x1="150"
            y1="130"
            x2="150"
            y2={deg % 30 === 0 ? 136 : 133}
            stroke={ink}
            strokeWidth={deg % 30 === 0 ? 1.1 : 0.55}
            transform={`rotate(${deg} 150 200)`}
          />
        ))}
      </g>

      {/* tətbiq olunmuş indekslər */}
      {indices.map((deg) => {
        if (deg === 90) return null; // tarix pəncərəsi
        const isCardinal = deg % 90 === 0;
        return (
          <g key={deg} transform={`rotate(${deg} 150 200)`}>
            <rect
              x={isCardinal ? 147.4 : 148.2}
              y={142}
              width={isCardinal ? 5.2 : 3.6}
              height={isCardinal ? 17 : 12}
              rx="1"
              fill="#c6a775"
            />
            <rect
              x={isCardinal ? 147.4 : 148.2}
              y={142}
              width={isCardinal ? 2.1 : 1.4}
              height={isCardinal ? 17 : 12}
              rx="1"
              fill="#ffffff"
              opacity="0.35"
            />
          </g>
        );
      })}

      {/* tarix pəncərəsi */}
      <rect
        x="200"
        y="191"
        width="22"
        height="18"
        rx="1.5"
        fill={isLightDial ? "#ffffff" : "#f2efe9"}
        stroke="#c6a775"
        strokeWidth="1"
      />
      <text
        x="211"
        y="204.5"
        textAnchor="middle"
        fontSize="12"
        fontFamily="Helvetica, Arial, sans-serif"
        fill="#1a1a1a"
      >
        {String(((seed * 3) % 28) + 1).padStart(2, "0")}
      </text>

      {/* əqrəblər */}
      <g transform={`rotate(${hourDeg} 150 200)`}>
        <rect x="146.6" y="146" width="6.8" height="60" rx="3.2" fill="#c6a775" />
        <rect x="148.4" y="150" width="3.2" height="48" rx="1.6" fill={ink} opacity="0.75" />
      </g>
      <g transform={`rotate(${minuteDeg} 150 200)`}>
        <rect x="147.4" y="128" width="5.2" height="78" rx="2.6" fill="#c6a775" />
        <rect x="148.8" y="132" width="2.4" height="66" rx="1.2" fill={ink} opacity="0.7" />
      </g>
      <g transform={`rotate(${secondDeg} 150 200)`}>
        <rect x="149.2" y="124" width="1.6" height="92" rx="0.8" fill="#c6a775" />
        <circle cx="150" cy="166" r="3.4" fill="none" stroke="#c6a775" strokeWidth="1.2" />
      </g>
      <circle cx="150" cy="200" r="4.2" fill={metal.light} />
      <circle cx="150" cy="200" r="2" fill={metal.dark} />

      {/* şüşə parıltısı */}
      <path d="M78 176 A76 76 0 0 1 196 134 L96 250 A76 76 0 0 1 78 176 Z" fill={`url(#${id}-glass)`} />
      <circle cx="150" cy="200" r="76" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1" />
    </svg>
  );
}
