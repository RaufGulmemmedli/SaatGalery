"use client";

import { ErrorScreen, type ErrorBoundaryProps } from "@/components/requests/ErrorScreen";

/** Satıcı panel layout-unun (sessiya yoxlanışı) və giriş səhifəsinin xətaları */
export default function SellerRootError(props: ErrorBoundaryProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-10">
      <ErrorScreen {...props} home={{ href: "/seller", label: "Satıcı panelinə qayıt" }} />
    </main>
  );
}
