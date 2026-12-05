import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { Notice } from "@/components/admin/AdminUI";
import { Logo } from "@/components/brand/Logo";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.admin.loginTitle,
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; expired?: string | string[] }>;
}) {
  const { next, expired } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center text-center">
          <Logo variant="stacked" size={40} />
          <p className="mt-7 font-sans text-[0.6875rem] uppercase tracking-[0.24em] text-gold-deep">
            {t.admin.title}
          </p>
        </div>

        <div className="border border-line bg-cream p-5 sm:p-7">
          <h1 className="font-display text-2xl font-light">{t.admin.loginTitle}</h1>
          <p className="mt-2 font-sans text-xs text-muted">{t.admin.loginSub}</p>

          {expired === "1" && (
            <div className="mt-5">
              <Notice tone="warn">Sessiyanız başa çatıb. Yenidən daxil olun.</Notice>
            </div>
          )}

          <AdminLoginForm nextPath={typeof next === "string" ? next : undefined} />
        </div>
      </div>
    </div>
  );
}
