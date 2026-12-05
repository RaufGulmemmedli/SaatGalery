import { AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { getSitePage } from "@/lib/queries";
import { DEFAULT_PAGES, type SitePageSlug } from "@/lib/content/defaults";

/**
 * Hüquqi/məlumat səhifəsi.
 * Bazada mətn varsa onu, yoxdursa koddakı şablonu göstərir. Mətn qaralama
 * olduqda ziyarətçiyə bunun hələ yekun olmadığı bildirilir.
 */
export async function SitePageView({ slug }: { slug: SitePageSlug }) {
  const fallback = DEFAULT_PAGES[slug];
  const page = await getSitePage(slug);

  const title = page?.title || fallback.title;
  const body = page?.body || fallback.body;
  const isDraft = !page || page.isDraft;

  return (
    <>
      <PageHeader title={title} />
      <Container narrow className="py-10 sm:py-16">
        {isDraft && (
          <p className="mb-8 flex items-start gap-3 border border-amber-400/40 bg-amber-400/5 px-4 py-4 font-sans text-xs leading-relaxed text-amber-800">
            <AlertCircle size={16} strokeWidth={1.4} className="mt-0.5 shrink-0" />
            Bu mətn qaralamadır və hələ yekunlaşdırılmayıb.
          </p>
        )}

        <div className="whitespace-pre-line break-words text-[0.9375rem] leading-[1.9] text-charcoal">
          {body}
        </div>
      </Container>
    </>
  );
}
