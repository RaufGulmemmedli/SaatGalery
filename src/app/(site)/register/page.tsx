import type { Metadata } from "next";
import { AuthShell } from "@/components/customer/AuthShell";
import { RegisterForm } from "@/components/customer/RegisterForm";
import { safeNextPath } from "@/components/customer/next-path";

export const metadata: Metadata = {
  title: "Qeydiyyat",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; expired?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);

  return (
    <AuthShell active="/register" next={next} title="Qeydiyyat">
      <RegisterForm next={next} expired={params.expired === "1"} />
    </AuthShell>
  );
}
