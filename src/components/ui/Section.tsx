import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export function Container({
  children,
  className,
  narrow = false,
}: {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <div className={cn(narrow ? "container-narrow" : "container-lux", className)}>{children}</div>
  );
}

export function Section({
  children,
  className,
  id,
  tone = "ivory",
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  tone?: "ivory" | "cream" | "sand";
}) {
  const tones = {
    ivory: "bg-ivory",
    cream: "bg-cream",
    sand: "bg-sand",
  } as const;
  return (
    <section id={id} className={cn("scroll-mt-16 py-14 sm:py-20 lg:py-28", tones[tone], className)}>
      {children}
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  sub,
  href,
  hrefLabel,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  href?: string;
  hrefLabel?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-9 flex flex-col gap-5 sm:mb-14 lg:flex-row lg:items-end lg:justify-between",
        align === "center" && "items-center text-center lg:flex-col lg:items-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <p className="eyebrow mb-4 flex items-center gap-3">
            {align === "center" && <span className="rule-gold" />}
            {eyebrow}
            <span className="rule-gold" />
          </p>
        )}
        <h2 className="text-balance-lux text-[clamp(1.9rem,4.2vw,3.4rem)]">{title}</h2>
        {sub && (
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-[0.9375rem]">{sub}</p>
        )}
      </div>

      {href && (
        <Link
          href={href}
          className="link-underline shrink-0 self-start font-sans lg:self-auto text-[0.75rem] uppercase tracking-[0.22em] text-gold-deep"
        >
          {hrefLabel ?? t.common.viewAll}
        </Link>
      )}
    </div>
  );
}
