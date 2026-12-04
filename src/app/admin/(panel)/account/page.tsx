import { redirect } from "next/navigation";
import { AdminCard } from "@/components/admin/AdminUI";
import { PageTitle } from "@/components/admin/people/PageParts";
import { getSession } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { AdminPasswordForm } from "./AdminPasswordForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Şifrəni dəyiş" };

/** Hər admin rolu öz şifrəsini burada dəyişir — ayrıca icazə tələb olunmur. */
export default async function AdminAccountPage() {
  const user = await getSession();
  if (!user) redirect("/admin/login?expired=1");

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Şifrəni dəyiş"
        sub={`${user.fullName} · ${user.email} · ${t.adminRole[user.role]}`}
      />
      <AdminCard className="max-w-md">
        <AdminPasswordForm email={user.email} />
      </AdminCard>
    </div>
  );
}
