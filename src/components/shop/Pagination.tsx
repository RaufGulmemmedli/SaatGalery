import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/**
 * Server-rendered səhifələmə — SEO üçün real <a> linkləri.
 */
export function Pagination({
  page,
  totalPages,
  pathname,
  searchParams,
}: {
  page: number;
  totalPages: number;
  pathname: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (key === "page") continue;
      if (typeof value === "string" && value) sp.set(key, value);
      else if (Array.isArray(value) && value[0]) sp.set(key, value[0]);
    }
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const pages = pageWindow(page, totalPages);

  return (
    <nav className="mt-16 flex flex-wrap items-center justify-center gap-1.5" aria-label={t.shop.page}>
      {page > 1 ? (
        <Link href={href(page - 1)} aria-label="Əvvəlki səhifə" className={itemClass(false)}>
          <ChevronLeft size={15} strokeWidth={1.4} />
        </Link>
      ) : (
        <span className={cn(itemClass(false), "pointer-events-none opacity-30")}>
          <ChevronLeft size={15} strokeWidth={1.4} />
        </span>
      )}

      {pages.map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} className="px-2 font-sans text-xs text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={itemClass(p === page)}
          >
            {p}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={href(page + 1)} aria-label="Növbəti səhifə" className={itemClass(false)}>
          <ChevronRight size={15} strokeWidth={1.4} />
        </Link>
      ) : (
        <span className={cn(itemClass(false), "pointer-events-none opacity-30")}>
          <ChevronRight size={15} strokeWidth={1.4} />
        </span>
      )}
    </nav>
  );
}

function itemClass(active: boolean) {
  return cn(
    "inline-flex h-10 min-w-10 items-center justify-center border px-2 font-sans text-xs tabular-nums transition-colors duration-300 sm:px-3",
    active
      ? "border-gold text-gold-deep"
      : "border-line text-ink hover:border-line-strong hover:text-gold-deep",
  );
}

function pageWindow(page: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const out: (number | null)[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);

  if (start > 2) out.push(null);
  for (let p = start; p <= end; p++) out.push(p);
  if (end < total - 1) out.push(null);
  out.push(total);

  return out;
}
