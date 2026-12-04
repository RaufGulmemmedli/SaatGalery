"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <Container narrow className="flex min-h-[70svh] flex-col items-center justify-center py-32 text-center">
      <p className="eyebrow mb-4">Xəta</p>
      <h1 className="text-[clamp(1.8rem,4.4vw,2.8rem)]">{t.errors.generalTitle}</h1>
      <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{t.errors.generalBody}</p>
      {error.digest && (
        <p className="mt-3 font-sans text-[10px] tracking-wider text-muted/60">
          ID: {error.digest}
        </p>
      )}
      <Button onClick={reset} className="mt-10">
        {t.errors.retry}
      </Button>
    </Container>
  );
}
