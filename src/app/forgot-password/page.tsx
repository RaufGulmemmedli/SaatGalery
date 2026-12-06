import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { Logo } from "@/components/brand/Logo";
import { resetAvailable } from "@/lib/password-reset";

export const metadata: Metadata = {
  title: "Şifrənin bərpası",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const { role } = await searchParams;
  if ((role !== "admin" && role !== "seller") || !resetAvailable()) notFound();

  const loginHref = role === "admin" ? "/admin/login" : "/seller/login";

  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo variant="stacked" size={40} />
          <p className="mt-6 font-sans text-[0.6875rem] uppercase tracking-[0.24em] text-gold-deep">
            {role === "admin" ? "Admin paneli" : "Satıcı paneli"}
          </p>
        </div>

        <div className="border border-line bg-cream p-6 sm:p-7">
          <h1 className="font-display text-2xl font-light">Şifrəni bərpa et</h1>
          <p className="mt-2 font-sans text-xs leading-relaxed text-muted">
            Hesabınızın e-poçtunu yazın, şifrəni yeniləmək üçün keçid göndərəcəyik.
          </p>

          <ForgotPasswordForm role={role} />

          <p className="mt-5 font-sans text-xs">
            <Link href={loginHref} className="text-gold-deep underline underline-offset-2">
              Girişə qayıt
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
