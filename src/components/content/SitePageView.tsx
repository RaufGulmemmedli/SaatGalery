import { AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { getSitePage } from "@/lib/queries";
import { DEFAULT_PAGES, type SitePageSlug } from "@/lib/content/defaults";
import { t } from "@/lib/i18n";

/**
 * Hüquqi/məlumat səhifəsi.
 * Bazada real mətn varsa onu göstərir; yoxdursa və ya qaralamadırsa
 * şablon mətni + "bu nümunə şablondur" xəbərdarlığı göstərilir.
 */
export async function SitePageView({ slug }: { slug: SitePageSlug }) {
  const fallback = DEFAULT_PAGES[slug];
  const page = await getSitePage(slug);

  const title = page?.title || fallback.title;
  const body = page && !page.isDraft ? page.body : page?.body || fallback.body;
  const isPlaceholder = !page || page.isDraft;

  return (
    <>
      <PageHeader title={title} />
      <Container narrow className="py-12 sm:py-16">
        {isPlaceholder && (
          <p className="mb-10 flex items-start gap-3 border border-amber-400/40 bg-amber-400/5 px-5 py-4 font-sans text-xs leading-relaxed text-amber-800/90">
            <AlertCircle size={16} strokeWidth={1.4} className="mt-0.5 shrink-0" />
            {t.pages.placeholderNotice}
          </p>
        )}

        <div className="whitespace-pre-line text-[15px] leading-[1.9] text-muted">{body}</div>
      </Container>
    </>
  );
}
