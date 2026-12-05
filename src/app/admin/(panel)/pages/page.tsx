import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { SitePageForm } from "@/components/admin/SitePageForm";
import { Badge } from "@/components/ui/Primitives";
import { listSitePages } from "@/server/queries/admin";
import { DEFAULT_PAGES, SITE_PAGE_SLUGS } from "@/lib/content/defaults";
import type { RawSearchParams } from "@/lib/searchParams";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../products/_lib/guard";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.sitePages.title };

export default async function AdminSitePagesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { allowed } = await adminPageAccess("content.write");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  const raw = await searchParams;
  const stored = await listSitePages();
  const active = SITE_PAGE_SLUGS.find((slug) => slug === raw.slug) ?? SITE_PAGE_SLUGS[0];

  const current = stored.find((p) => p.slug === active);
  const fallback = DEFAULT_PAGES[active];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.sitePages.title}</h1>

      <Notice tone="warn">{t.admin.sitePages.notice}</Notice>

      <nav className="flex flex-wrap gap-2" aria-label={t.admin.sitePages.title}>
        {SITE_PAGE_SLUGS.map((slug) => {
          const row = stored.find((p) => p.slug === slug);
          return (
            <Link
              key={slug}
              href={`/admin/pages?slug=${slug}`}
              aria-current={active === slug ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 border px-3.5 py-2 font-sans text-[0.6875rem] uppercase tracking-[0.14em] transition-colors",
                active === slug
                  ? "border-gold text-gold-deep"
                  : "border-line text-muted hover:border-line-strong hover:text-ink",
              )}
            >
              {DEFAULT_PAGES[slug].title}
              {(!row || row.isDraft) && <Badge tone="muted">Qaralama</Badge>}
            </Link>
          );
        })}
      </nav>

      <AdminCard
        title={DEFAULT_PAGES[active].title}
        action={
          <Link
            href={`/${active}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-gold-deep"
          >
            /{active}
            <ExternalLink size={11} strokeWidth={1.5} />
          </Link>
        }
      >
        <SitePageForm
          key={active}
          slug={active}
          title={current?.title ?? fallback.title}
          body={current?.body ?? fallback.body}
          isDraft={current ? current.isDraft : true}
        />
      </AdminCard>
    </div>
  );
}
