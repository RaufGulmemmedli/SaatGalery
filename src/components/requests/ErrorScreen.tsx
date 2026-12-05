"use client";

import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonClass } from "@/components/ui/Button";

export type ErrorBoundaryProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** Error boundary-lərin ortaq ekranı */
export function ErrorScreen({
  error,
  reset,
  home,
}: ErrorBoundaryProps & { home?: { href: string; label: string } }) {
  const router = useRouter();

  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  // `reset` təkbaşına server komponentlərini yenidən yükləmir
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div className="border border-line bg-cream px-6 py-14 text-center">
      <p className="font-display text-2xl font-light text-ink">Xəta baş verdi</p>
      <p className="mt-3 font-sans text-sm leading-relaxed text-muted">
        Məlumatı yükləmək alınmadı. İnternet bağlantısını yoxlayıb yenidən cəhd edin.
      </p>
      {error.digest && (
        <p className="mt-3 break-all font-sans text-[0.6875rem] tracking-wider text-muted">
          ID: {error.digest}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={retry}>
          Yenidən cəhd et
        </Button>
        {home && (
          // <a>: tam yenidən yükləmə nasaz vəziyyəti də təmizləyir
          <a href={home.href} className={buttonClass("outline", "md")}>
            {home.label}
          </a>
        )}
      </div>
    </div>
  );
}
