"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { t } from "@/lib/i18n";

/* ------------------------------------------------------------- panel/kart */

export function AdminCard({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 border border-line bg-cream", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          {title && (
            <h2 className="font-sans text-[0.75rem] uppercase tracking-[0.2em] text-gold-deep">{title}</h2>
          )}
          {action}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ cədvəl */

export function AdminTable({
  head,
  children,
  empty,
}: {
  head: ReactNode[];
  children: ReactNode;
  empty?: string;
}) {
  const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);

  if (!hasRows) {
    return (
      <p className="py-10 text-center font-sans text-sm text-muted">
        {empty ?? t.admin.dashboard.noData}
      </p>
    );
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
      <table className="w-full min-w-[640px] border-collapse">
        <thead>
          <tr className="border-b border-line">
            {head.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="whitespace-nowrap px-3 py-3 text-left font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted first:pl-0 last:pr-0"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Td({
  children,
  className,
  colSpan,
}: {
  children?: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        "px-3 py-3.5 font-sans text-sm text-ink first:pl-0 last:pr-0 align-middle",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function Tr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <tr className={cn("border-b border-line/60 transition-colors hover:bg-sand", className)}>
      {children}
    </tr>
  );
}

/* ------------------------------------------------------------------ status */

/** Kredit sorğusu statusları */
const STATUS_TONE: Record<string, string> = {
  NEW: "border-amber-600/35 bg-amber-50 text-amber-800",
  CONTACTED: "border-sky-600/35 bg-sky-50 text-sky-800",
  REVIEWING: "border-indigo-600/35 bg-indigo-50 text-indigo-800",
  APPROVED: "border-violet-600/35 bg-violet-50 text-violet-800",
  COMPLETED: "border-emerald-600/35 bg-emerald-50 text-emerald-800",
  REJECTED: "border-red-600/35 bg-red-50 text-red-700",
  CANCELLED: "border-line-strong bg-sand text-muted",
};

export function StatusPill({ status, label }: { status: string; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap border px-2.5 py-1 font-sans text-[0.625rem] uppercase tracking-[0.14em]",
        STATUS_TONE[status] ?? "border-line-strong text-muted",
      )}
    >
      {label}
    </span>
  );
}

/* ------------------------------------------------------------- form düymələri */

export function SubmitButton({
  children,
  variant = "primary",
  size = "md",
  className,
}: {
  children: ReactNode;
  variant?: "primary" | "outline" | "ghost" | "gold" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} size={size} disabled={pending} className={className}>
      {pending ? t.common.loading : children}
    </Button>
  );
}

/** Təsdiq tələb edən silmə düyməsi */
export function ConfirmSubmit({
  children,
  message,
  className,
}: {
  children: ReactNode;
  message: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="danger"
      size="sm"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {pending ? t.common.loading : children}
    </Button>
  );
}

/* -------------------------------------------------------------- bildirişlər */

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "error" | "success" | "warn";
  children: ReactNode;
}) {
  const tones = {
    info: "border-line text-muted",
    error: "border-red-500/40 bg-red-500/5 text-red-700",
    success: "border-emerald-500/40 bg-emerald-500/5 text-emerald-700",
    warn: "border-amber-400/40 bg-amber-400/5 text-amber-800",
  } as const;

  return (
    <p className={cn("border px-4 py-3 font-sans text-xs leading-relaxed", tones[tone])}>
      {children}
    </p>
  );
}

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="h-full min-w-0 border border-line bg-cream p-4 sm:p-5">
      <p className="label-muted break-words">{label}</p>
      <p className="mt-2 font-display text-3xl font-light tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 font-sans text-[0.6875rem] text-muted">{hint}</p>}
    </div>
  );
}
