import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FormAlert } from "./FormAlert";
import { authHref } from "./next-path";

const TABS = [
  { page: "/login", label: "Daxil ol" },
  { page: "/register", label: "Qeydiyyat" },
] as const;

/** Giriş və qeydiyyat səhifələrinin ortaq qabığı. */
export function AuthShell({
  active,
  next,
  title,
  children,
}: {
  active: "/login" | "/register";
  next: string | null;
  title: string;
  children: ReactNode;
}) {
  const fromCheckout = next?.startsWith("/checkout") ?? false;

  return (
    <div className="mx-auto w-full max-w-md px-5 pb-20 pt-28 sm:pb-28 sm:pt-36">
      <h1 className="text-center text-4xl sm:text-5xl">{title}</h1>

      <nav aria-label="Giriş və qeydiyyat" className="mt-8 grid grid-cols-2 border border-line">
        {TABS.map((tab) => (
          <Link
            key={tab.page}
            href={authHref(tab.page, next)}
            aria-current={tab.page === active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center justify-center text-[0.75rem] uppercase tracking-[0.18em] transition-colors",
              tab.page === active ? "bg-ink text-ivory" : "text-muted hover:text-ink",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      {fromCheckout && (
        <div className="mt-5">
          <FormAlert tone="info">
            Kredit sorğusunu tamamlamaq üçün daxil olun və ya qeydiyyatdan keçin. Səbətiniz yadda
            qalır.
          </FormAlert>
        </div>
      )}

      <div className="card-lux mt-5 p-5 sm:p-8">{children}</div>
    </div>
  );
}
