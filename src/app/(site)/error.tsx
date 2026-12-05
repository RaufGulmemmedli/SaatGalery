"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

export default function SiteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  // `reset` təkbaşına server komponentlərini yenidən işlətmir — məlumat da yenilənsin
  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <Container narrow className="flex min-h-[70svh] flex-col items-center justify-center py-32 text-center">
      <p className="eyebrow mb-4">Xəta</p>
      <h1 className="text-[clamp(1.8rem,4.4vw,2.8rem)]">{t.errors.generalTitle}</h1>
      <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{t.errors.generalBody}</p>
      {error.digest && (
        <p className="mt-3 break-all font-sans text-[0.6875rem] tracking-wider text-muted">
          ID: {error.digest}
        </p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button onClick={retry}>{t.errors.retry}</Button>
        <ButtonLink href="/" variant="outline">
          {t.errors.notFoundCta}
        </ButtonLink>
      </div>
    </Container>
  );
}
