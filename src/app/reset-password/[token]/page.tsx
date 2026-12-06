import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { Logo } from "@/components/brand/Logo";
import { FormAlert } from "@/components/seller/FormAlert";
import { prisma } from "@/lib/prisma";
import { hashResetToken, RESET_TOKEN_PATTERN } from "@/lib/password-reset";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yeni şifrə",
  robots: { index: false, follow: false },
  // Gizli link başqa sayta ötürülməsin
  referrer: "no-referrer",
};

async function isValidToken(token: string): Promise<boolean> {
  if (!RESET_TOKEN_PATTERN.test(token)) return false;
  try {
    const record = await prisma.passwordReset.findUnique({
      where: { tokenHash: hashResetToken(token) },
      select: { expiresAt: true },
    });
    return Boolean(record && record.expiresAt > new Date());
  } catch (error) {
    console.error("[reset-password]", error);
    return false;
  }
}

export default async function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const valid = await isValidToken(token);

  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo variant="stacked" size={40} />
        </div>

        <div className="border border-line bg-cream p-6 sm:p-7">
          <h1 className="font-display text-2xl font-light">Yeni şifrə təyin edin</h1>

          {valid ? (
            <ResetPasswordForm token={token} />
          ) : (
            <div className="mt-6 flex flex-col gap-4">
              <FormAlert tone="error">
                Link etibarsızdır, vaxtı bitib və ya artıq istifadə olunub. Giriş səhifəsindən
                &quot;Şifrəni unutmusunuz?&quot; keçidi ilə yeni link sifariş edin.
              </FormAlert>
              <p className="font-sans text-xs">
                <Link href="/seller/login" className="text-gold-deep underline underline-offset-2">
                  Satıcı girişi
                </Link>
                {" · "}
                <Link href="/admin/login" className="text-gold-deep underline underline-offset-2">
                  Admin girişi
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
