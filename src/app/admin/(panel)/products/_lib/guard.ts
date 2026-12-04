import { redirect } from "next/navigation";
import { can, getSession, type Permission, type SessionUser } from "@/lib/auth";

/**
 * Kataloq səhifələrinin ilk sətri. Sessiya etibarsızdırsa girişə (`expired=1`
 * köhnə cookie-ni sildirir), icazə yoxdursa `allowed: false` qaytarır.
 */
export async function adminPageAccess(
  permission: Permission,
): Promise<{ user: SessionUser; allowed: boolean }> {
  const user = await getSession();
  if (!user) redirect("/admin/login?expired=1");
  return { user, allowed: can(user.role, permission) };
}
