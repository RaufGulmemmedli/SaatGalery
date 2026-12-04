import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { can, getSession } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { getNavCounts } from "@/server/queries/admin-people";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: { default: t.admin.title, template: `%s | ${t.admin.title}` },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  // Middleware yalnız token imzasını yoxlayır. Hesab deaktivdirsə və ya şifrə
  // dəyişibsə, `expired=1` köhnə cookie-ni silir (redirect dövrü yaranmır).
  if (!user) redirect("/admin/login?expired=1");

  // Say nişanları köməkçidir — alınmasa panel yenə açılmalıdır
  const counts = await getNavCounts({
    requests: can(user.role, "request.read"),
    messages: can(user.role, "customer.read"),
  }).catch((error) => {
    console.error("[admin/layout]", error);
    return { newRequests: 0, unreadMessages: 0 };
  });

  return (
    <AdminShell
      user={{ fullName: user.fullName, email: user.email, role: user.role }}
      badges={{
        "/admin/requests": counts.newRequests,
        "/admin/messages": counts.unreadMessages,
      }}
    >
      {children}
    </AdminShell>
  );
}
