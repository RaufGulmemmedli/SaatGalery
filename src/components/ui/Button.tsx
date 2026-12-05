import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost" | "gold" | "danger";
type Size = "sm" | "md" | "lg";

// Hündürlük `min-h` ilədir: 375px ekranda uzun Azərbaycan mətni iki sətrə keçə bilsin.
const base =
  "inline-flex items-center justify-center gap-2 text-center font-sans uppercase leading-snug tracking-[0.18em] " +
  "transition-all duration-500 disabled:pointer-events-none disabled:opacity-40 " +
  "[transition-timing-function:var(--ease-lux)] select-none";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-ivory hover:bg-gold-deep",
  outline:
    "border border-line-strong text-ink hover:border-gold hover:text-gold-deep bg-transparent",
  ghost: "text-ink hover:text-gold-deep bg-transparent",
  gold: "border border-gold text-gold-deep hover:border-gold-deep hover:bg-gold-deep hover:text-ivory bg-transparent",
  danger: "border border-red-600/40 text-red-700 hover:border-red-600/70 hover:bg-red-600/10",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 px-4 py-2 text-[0.6875rem]",
  md: "min-h-11 px-5 py-2.5 text-[0.75rem] sm:px-7",
  lg: "min-h-14 px-6 py-3 text-[0.8125rem] sm:px-10",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
};

export function Button({ variant = "primary", size = "md", className, ...props }: ButtonProps) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "children"> & {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
};

export function ButtonLink({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
