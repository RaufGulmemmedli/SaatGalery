import type { ReactNode } from "react";
import type { CreditRequestStatus } from "@prisma/client";
import { STATUS_LABELS } from "@/lib/credit";
import { cn } from "@/lib/utils";

const STATUS_TONES: Record<CreditRequestStatus, string> = {
  NEW: "border-amber-600/35 bg-amber-50 text-amber-800",
  CONTACTED: "border-sky-600/35 bg-sky-50 text-sky-800",
  REVIEWING: "border-indigo-600/35 bg-indigo-50 text-indigo-800",
  APPROVED: "border-emerald-600/35 bg-emerald-50 text-emerald-800",
  COMPLETED: "border-emerald-700 bg-emerald-700 text-white",
  REJECTED: "border-red-600/35 bg-red-50 text-red-700",
  CANCELLED: "border-line-strong bg-sand text-muted",
};

export function RequestStatusBadge({ status }: { status: CreditRequestStatus }) {
  return <Chip className={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Chip>;
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-2 py-1 font-sans text-[0.6875rem] font-medium uppercase tracking-[0.08em]",
        "border-line-strong text-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Card({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 border border-line bg-cream", className)}>
      <h2 className="border-b border-line px-4 py-3.5 font-sans text-[0.75rem] font-medium uppercase tracking-[0.2em] text-gold-deep sm:px-5">
        {title}
      </h2>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function Alert({
  tone,
  children,
}: {
  tone: "danger" | "warn" | "info";
  children: ReactNode;
}) {
  const tones = {
    danger: "border-red-600/40 bg-red-50 text-red-800",
    warn: "border-amber-600/40 bg-amber-50 text-amber-900",
    info: "border-line bg-cream text-charcoal",
  } as const;
  return (
    <div
      role={tone === "info" ? undefined : "alert"}
      className={cn("border px-4 py-3 font-sans text-sm leading-relaxed", tones[tone])}
    >
      {children}
    </div>
  );
}
