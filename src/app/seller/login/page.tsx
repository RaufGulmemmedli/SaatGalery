import type { Metadata } from "next";
import { SellerLoginForm } from "@/components/seller/SellerLoginForm";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { resetAvailable } from "@/lib/password-reset";

export const metadata: Metadata = { title: "Satıcı girişi" };

export default async function SellerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; expired?: string }>;
}) {
  const { next, expired } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo variant="stacked" size={40} />
          <p className="mt-6 font-sans text-[0.6875rem] uppercase tracking-[0.24em] text-gold-deep">
            Satıcı paneli
          </p>
        </div>

        <div className="border border-line bg-cream p-6 sm:p-7">
          <h1 className="font-display text-2xl font-light">Daxil olun</h1>
          <p className="mt-2 font-sans text-xs leading-relaxed text-muted">
            Administratorun sizə verdiyi e-poçt və şifrə ilə daxil olun.
          </p>

          {expired === "1" && (
            <p className="mt-5 border border-amber-500/40 bg-amber-50 px-4 py-3 font-sans text-xs text-amber-800">
              Sessiyanız başa çatıb. Yenidən daxil olun.
            </p>
          )}

          <SellerLoginForm nextPath={typeof next === "string" ? next : undefined} />

          <p className="mt-5 font-sans text-xs leading-relaxed text-muted">
            {resetAvailable() ? (
              <Link
                href="/forgot-password?role=seller"
                className="text-gold-deep underline underline-offset-2"
              >
                Şifrəni unutmusunuz?
              </Link>
            ) : (
              "Şifrəni unutmusunuzsa, administratorla əlaqə saxlayın."
            )}
          </p>
        </div>
      </div>
    </main>
  );
}
