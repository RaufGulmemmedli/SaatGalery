import Link from "next/link";
import { AdminCard, AdminTable, ConfirmSubmit, Notice, Td, Tr } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminUsers } from "@/server/queries/admin";
import { deleteAdminUser, saveAdminUser } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/validators";
import { formatDateTime } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.users.title };

const FIELDS: FieldDef[] = [
  { name: "fullName", label: t.admin.users.fullName, type: "text", required: true },
  { name: "email", label: t.admin.users.email, type: "text", required: true },
  {
    name: "role",
    label: t.admin.users.role,
    type: "select",
    options: ADMIN_ROLES.map((r) => ({ value: r, label: t.adminRole[r] })),
  },
  {
    name: "password",
    label: t.admin.users.password,
    type: "password",
    hint: t.admin.users.passwordHint,
  },
  { name: "isActive", label: t.admin.users.isActive, type: "checkbox" },
];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const [users, me] = await Promise.all([listAdminUsers(), getSession()]);

  if (!can(me?.role, "user.read")) {
    return <Notice tone="error">{t.admin.noPermission}</Notice>;
  }

  const canWrite = can(me?.role, "user.write");
  const canDelete = can(me?.role, "user.delete");
  const editing = editId ? users.find((u) => u.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.users.title}</h1>

      <Notice>{t.admin.rolesNotice}</Notice>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <AdminTable
            head={[
              t.admin.users.fullName,
              t.admin.users.email,
              t.admin.users.role,
              t.admin.users.lastLogin,
              "",
              "",
            ]}
            empty={t.admin.users.empty}
          >
            {users.map((u) => (
              <Tr key={u.id}>
                <Td>
                  {u.fullName}
                  {u.id === me?.id && (
                    <span className="ml-2 font-sans text-[10px] text-gold-deep">(siz)</span>
                  )}
                </Td>
                <Td className="text-muted">{u.email}</Td>
                <Td>
                  <Badge tone={u.role === "SUPERADMIN" ? "gold" : "muted"}>
                    {t.adminRole[u.role]}
                  </Badge>
                </Td>
                <Td className="whitespace-nowrap text-muted">
                  {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "—"}
                </Td>
                <Td>{!u.isActive && <Badge tone="muted">Passiv</Badge>}</Td>
                <Td className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    {canWrite && (
                      <Link
                        href={`/admin/users?edit=${u.id}`}
                        className="font-sans text-[10px] uppercase tracking-wider text-muted hover:text-gold-deep"
                      >
                        {t.common.edit}
                      </Link>
                    )}
                    {canDelete && u.id !== me?.id && (
                      <form action={deleteAdminUser}>
                        <input type="hidden" name="id" value={u.id} />
                        <ConfirmSubmit message={`${u.email} — ${t.admin.products.deleteConfirm}`}>
                          {t.common.delete}
                        </ConfirmSubmit>
                      </form>
                    )}
                  </span>
                </Td>
              </Tr>
            ))}
          </AdminTable>
        </AdminCard>

        {canWrite && (
          <AdminCard>
            <EntityForm
              action={saveAdminUser}
              fields={FIELDS}
              hiddenId={editing?.id}
              resetHref="/admin/users"
              title={editing ? t.common.edit : t.admin.users.new}
              values={
                editing
                  ? {
                      fullName: editing.fullName,
                      email: editing.email,
                      role: editing.role,
                      isActive: editing.isActive,
                    }
                  : { role: "VIEWER", isActive: true }
              }
            />
          </AdminCard>
        )}
      </div>
    </div>
  );
}
