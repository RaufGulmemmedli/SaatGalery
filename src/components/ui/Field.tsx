import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

// Mobildə 16px: iOS fokuslananda səhifəni avtomatik böyütməsin.
const controlBase =
  "w-full min-w-0 border border-line bg-cream px-4 py-3 font-sans text-base text-ink sm:text-sm " +
  "placeholder:text-muted/70 transition-colors duration-300 " +
  "focus:border-gold focus:outline-none disabled:opacity-50";

export function Label({
  htmlFor,
  children,
  required,
  hint,
}: {
  htmlFor?: string;
  children: ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2 flex items-baseline gap-2 font-sans text-[0.75rem] uppercase tracking-[0.16em] text-muted"
    >
      <span>
        {children}
        {required && <span className="ml-1 text-gold-deep">*</span>}
      </span>
      {hint && <span className="text-[0.75rem] normal-case tracking-normal text-muted">{hint}</span>}
    </label>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-1.5 font-sans text-xs text-red-700">
      {children}
    </p>
  );
}

export function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className,
}: {
  label?: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <Label htmlFor={htmlFor} required={required} hint={hint}>
          {label}
        </Label>
      )}
      {children}
      <FieldError>{error}</FieldError>
    </div>
  );
}

export function Input({
  className,
  invalid,
  ...props
}: ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      className={cn(controlBase, invalid && "border-red-500/60", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(controlBase, "min-h-28 resize-y", invalid && "border-red-500/60", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

/** `appearance-none` oxu gizlədir — siyahı olduğu bilinsin deyə ox fon kimi çəkilir. */
const SELECT_CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236e6960' stroke-width='1.6'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;

export function Select({
  className,
  invalid,
  children,
  style,
  ...props
}: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <select
      className={cn(
        controlBase,
        "appearance-none pr-10",
        invalid && "border-red-500/60",
        className,
      )}
      style={{
        backgroundImage: SELECT_CHEVRON,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 0.75rem center",
        backgroundSize: "1rem",
        ...style,
      }}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  );
}

export function Checkbox({
  label,
  className,
  id,
  ...props
}: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label
      htmlFor={id}
      className={cn("flex cursor-pointer items-center gap-3 font-sans text-sm text-ink", className)}
    >
      <input
        id={id}
        type="checkbox"
        // Doğma checkbox: seçiləndə "quş" işarəsi aydın görünür.
        className="size-5 shrink-0 cursor-pointer accent-gold-deep"
        {...props}
      />
      <span className="leading-snug">{label}</span>
    </label>
  );
}

export function Radio({
  label,
  description,
  className,
  id,
  ...props
}: ComponentProps<"input"> & { label: ReactNode; description?: ReactNode }) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 border border-line p-4 transition-colors duration-300 hover:border-line-strong has-[:checked]:border-gold",
        className,
      )}
    >
      <input
        id={id}
        type="radio"
        className="mt-0.5 size-4 shrink-0 appearance-none rounded-full border border-line-strong transition-colors checked:border-[5px] checked:border-gold"
        {...props}
      />
      <span className="flex flex-col gap-1">
        <span className="font-sans text-sm text-ink">{label}</span>
        {description && (
          <span className="font-sans text-xs leading-relaxed text-muted">{description}</span>
        )}
      </span>
    </label>
  );
}
