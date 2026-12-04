import { redirect } from "next/navigation";
import { can, getSession } from "@/lib/auth";
import type { Permission } from "@/lib/rbac";

/** Səhifələr üçün: sessiya yoxdursa girişə, icazə varsa `allowed: true` */
export async function adminPageAccess(permission: Permission) {
  const user = await getSession();
  if (!user) redirect("/admin/login?expired=1");
  return { user, allowed: can(user.role, permission) };
}
