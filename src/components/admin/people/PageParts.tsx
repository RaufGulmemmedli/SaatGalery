import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, Search } from "lucide-react";
import { Notice } from "@/components/admin/AdminUI";
import { Badge } from "@/components/ui/Primitives";
import { buttonClass } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { t } from "@/lib/i18n";

export function PageTitle({
  title,
  sub,
  back,
  children,
}: {
  title: string;
  sub?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3">
      {back && (
        <Link
          href={back.href}
          className="inline-flex w-fit items-center gap-1 py-1 font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-gold-deep"
        >
          <ChevronLeft size={13} strokeWidth={1.4} />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words font-display text-3xl font-light">{title}</h1>
          {sub && <div className="mt-1.5 font-sans text-xs text-muted">{sub}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}

export function NoAccess() {
  return <Notice tone="error">{t.admin.noPermission}</Notice>;
}

export function ActiveBadge({ active }: { active: boolean }) {
  return <Badge tone={active ? "success" : "muted"}>{active ? "Aktiv" : "Deaktiv"}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center font-sans text-sm text-muted">{children}</p>;
}

/** Sadə GET axtarış forması (JS tələb etmir) */
export function SearchForm({
  action,
  query,
  placeholder,
}: {
  action: string;
  query: string;
  placeholder: string;
}) {
  return (
    <form action={action} method="get" role="search" className="flex flex-wrap gap-2">
      <Input
        key={query}
        name="q"
        type="search"
        defaultValue={query}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-cream text-base sm:max-w-sm sm:text-sm"
      />
      <button type="submit" className={buttonClass("outline", "md", "h-auto px-4")}>
        <Search size={14} strokeWidth={1.4} />
        <span className="sr-only sm:not-sr-only">Axtar</span>
      </button>
      {query && (
        <Link href={action} className={buttonClass("ghost", "md", "h-auto px-3")}>
          Sıfırla
        </Link>
      )}
    </form>
  );
}
