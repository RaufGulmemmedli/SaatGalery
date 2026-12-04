import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: { default: t.admin.title, template: `%s | ${t.admin.title}` },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  // Middleware də yoxlayır, amma qat-qat müdafiə: burada da təkrar yoxlanılır.
  if (!user) redirect("/admin/login");

  return (
    <AdminShell user={{ fullName: user.fullName, email: user.email, role: user.role }}>
      {children}
    </AdminShell>
  );
}
