import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatAzn } from "@/lib/money";
import { monthlyFromQepik } from "@/lib/catalog/pricing";

/* ------------------------------------------------------------------ Badge */

type BadgeTone = "gold" | "ink" | "muted" | "danger" | "success";

const badgeTones: Record<BadgeTone, string> = {
  gold: "border-gold/70 bg-cream/80 text-gold-deep",
  ink: "border-ink/70 bg-ink text-ivory",
  muted: "border-line-strong bg-cream/80 text-muted",
  danger: "border-red-600/40 bg-red-50 text-red-700",
  success: "border-emerald-600/35 bg-emerald-50 text-emerald-800",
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
        "inline-flex items-center border px-2.5 py-1 font-sans text-[0.625rem] uppercase tracking-[0.18em]",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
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
    sm: "text-[0.875rem]",
    md: "text-[0.9375rem]",
    lg: "text-2xl sm:text-3xl",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 font-sans",
        sizes[size],
        className,
      )}
    >
      <span className="tabular-nums tracking-wide text-ink">{formatAzn(priceQepik)}</span>
      {!!oldPriceQepik && oldPriceQepik > priceQepik && (
        <s className="text-[0.8em] tabular-nums text-muted">
          <span className="sr-only">Əvvəlki qiymət: </span>
          {formatAzn(oldPriceQepik)}
        </s>
      )}
    </span>
  );
}

/** Endirim faizlə deyil, AZN məbləği ilə göstərilir */
export function DiscountBadge({
  priceQepik,
  oldPriceQepik,
}: {
  priceQepik: number;
  oldPriceQepik?: number | null;
}) {
  if (!oldPriceQepik || oldPriceQepik <= priceQepik) return null;
  return (
    <Badge tone="ink" className="tabular-nums">
      −{formatAzn(oldPriceQepik - priceQepik)}
    </Badge>
  );
}

/** "ayda X ₼-dan" — ən uzun kredit müddəti üzrə */
export function MonthlyFrom({
  creditPriceQepik,
  className,
}: {
  creditPriceQepik: number;
  className?: string;
}) {
  return (
    <p className={cn("font-sans text-[0.875rem] leading-snug text-gold-deep", className)}>
      ayda{" "}
      <strong className="font-medium tabular-nums">
        {formatAzn(monthlyFromQepik(creditPriceQepik))}
      </strong>
      -dan
    </p>
  );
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
        <h1 className="break-words text-[clamp(2.1rem,5vw,3.8rem)]">{title}</h1>
        {sub && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">{sub}</p>}
        {children}
      </div>
    </header>
  );
}
