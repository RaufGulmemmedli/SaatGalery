import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { WatchIllustration } from "@/components/watch/WatchIllustration";
import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <Container narrow className="flex min-h-[72svh] flex-col items-center justify-center py-32 text-center">
      <div className="mb-10 h-40 w-32 opacity-40">
        <WatchIllustration seed={404} uid="nf" dialColor="qara" showStrap={false} />
      </div>
      <p className="eyebrow mb-4">404</p>
      <h1 className="text-[clamp(2rem,5vw,3.2rem)]">{t.errors.notFoundTitle}</h1>
      <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{t.errors.notFoundBody}</p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <ButtonLink href="/">{t.errors.notFoundCta}</ButtonLink>
        <ButtonLink href="/shop" variant="outline">
          {t.nav.shop}
        </ButtonLink>
      </div>
    </Container>
  );
}
