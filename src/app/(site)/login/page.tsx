import type { Metadata } from "next";
import { AuthShell } from "@/components/customer/AuthShell";
import { LoginForm } from "@/components/customer/LoginForm";
import { safeNextPath } from "@/components/customer/next-path";

export const metadata: Metadata = {
  title: "Daxil ol",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; expired?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <AuthShell active="/login" next={next} title="Daxil ol">
      <LoginForm next={next} expired={params.expired === "1"} />
    </AuthShell>
  );
}
