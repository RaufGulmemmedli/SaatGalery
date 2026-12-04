"use client";

import { ErrorScreen, type ErrorBoundaryProps } from "@/components/requests/ErrorScreen";

/** Aşağı səviyyədə tutulmayan xətalar (məs. alt layout-lar) */
export default function RootError(props: ErrorBoundaryProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-10">
      <ErrorScreen {...props} home={{ href: "/", label: "Ana səhifə" }} />
    </main>
  );
}
