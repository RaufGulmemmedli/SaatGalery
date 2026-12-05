"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import "./globals.css";

/** Son müdafiə: kök layout çökəndə öz <html> və <body> ilə göstərilir */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="az">
      <body className="min-h-screen antialiased">
        <title>Xəta baş verdi</title>
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-2xl">Xəta baş verdi</h1>
          <p className="text-sm text-muted">
            Səhifəni açmaq alınmadı. İnternet bağlantısını yoxlayıb yenidən cəhd edin.
          </p>
          {error.digest && <p className="break-all text-[0.6875rem] text-muted">ID: {error.digest}</p>}
          <Button type="button" onClick={() => window.location.reload()}>
            Yenidən cəhd et
          </Button>
        </main>
      </body>
    </html>
  );
}
