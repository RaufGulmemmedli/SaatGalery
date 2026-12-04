import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatAzn, discountPercent } from "@/lib/money";
import { t } from "@/lib/i18n";

/* ------------------------------------------------------------------ Badge */

type BadgeTone = "gold" | "ink" | "muted" | "danger" | "success" | "demo";

const badgeTones: Record<BadgeTone, string> = {
  gold: "border-gold/70 bg-cream/80 text-gold-deep",
  ink: "border-ink/70 bg-ink text-ivory",
  muted: "border-line-strong bg-cream/80 text-muted",
  danger: "border-red-600/40 bg-red-50 text-red-700",
  success: "border-emerald-600/35 bg-emerald-50 text-emerald-800",
  demo: "border-amber-600/35 bg-amber-50 text-amber-800",
};

export function Badge({
  children,
  tone = "gold",
  className,
  title,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center border px-2.5 py-1 font-sans text-[9px] uppercase tracking-[0.18em]",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Demo məlumat nişanı — real inventardan fərqlənsin deyə */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="demo" className={className} title={t.common.demoNotice}>
      {t.common.demo}
    </Badge>
  );
}

/* ------------------------------------------------------------------ Price */

export function Price({
  priceQepik,
  oldPriceQepik,
  size = "md",
  className,
}: {
  priceQepik: number;
  oldPriceQepik?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "text-[13px]",
    md: "text-[15px]",
    lg: "text-2xl sm:text-3xl",
  } as const;

  return (
    <span className={cn("inline-flex items-baseline gap-2.5 font-sans", sizes[size], className)}>
      <span className="tabular-nums tracking-wide text-ink">{formatAzn(priceQepik)}</span>
      {oldPriceQepik && oldPriceQepik > priceQepik && (
        <span className="tabular-nums text-[0.8em] text-muted line-through">
          {formatAzn(oldPriceQepik)}
        </span>
      )}
    </span>
  );
}

export function DiscountBadge({
  priceQepik,
  oldPriceQepik,
}: {
  priceQepik: number;
  oldPriceQepik?: number | null;
}) {
  const pct = discountPercent(priceQepik, oldPriceQepik);
  if (pct === null) return null;
  return <Badge tone="ink">{t.product.badgeDiscount(pct)}</Badge>;
}

/* --------------------------------------------------------------- Skeleton */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="aspect-[4/5] w-full" />
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-24" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- EmptyState */

export function EmptyState({
  title,
  body,
  action,
  icon,
  className,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center border border-line bg-cream px-6 py-20 text-center",
        className,
      )}
    >
      {icon && <div className="mb-6 text-gold">{icon}</div>}
      <p className="font-display text-xl font-light text-ink sm:text-2xl">{title}</p>
      {body && <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-8">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Stars */

export function Stars({ rating, className }: { rating: number; className?: string }) {
  const full = Math.round(Math.min(5, Math.max(0, rating)));
  return (
    <span
      className={cn("inline-flex gap-0.5 text-gold-deep", className)}
      aria-label={`${full} / 5`}
      role="img"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="13" height="13" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5L2.6 9.4l6.5-.9L12 2.6z"
            fill={i < full ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1"
            opacity={i < full ? 1 : 0.35}
          />
        </svg>
      ))}
    </span>
  );
}

/* --------------------------------------------------------------- Divider */

export function GoldRule({ className }: { className?: string }) {
  return <span className={cn("block h-px w-12 bg-gold", className)} aria-hidden="true" />;
}

/* ----------------------------------------------------------- Page heading */

export function PageHeader({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <header className="border-b border-line bg-sand pb-12 pt-32 sm:pt-40">
      <div className="container-lux">
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        <h1 className="text-[clamp(2.1rem,5vw,3.8rem)]">{title}</h1>
        {sub && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{sub}</p>}
        {children}
      </div>
    </header>
  );
}
