import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminUsers } from "@/server/queries/admin";
import { deleteAdminUser, saveAdminUser } from "@/server/actions/admin";
import { can } from "@/lib/auth";
import { ADMIN_ROLES } from "@/lib/validators";
import { cn } from "@/lib/utils";
import { formatBakuDateTime } from "@/components/requests/format";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../products/_lib/guard";
import { EntityItem, EntityList } from "../brands/_components/EntityList";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.users.title };

const FIELDS: FieldDef[] = [
  { name: "fullName", label: t.admin.users.fullName, type: "text", required: true, wide: true },
  { name: "email", label: t.admin.users.email, type: "email", required: true, wide: true },
  {
    name: "role",
    label: t.admin.users.role,
    type: "select",
    options: ADMIN_ROLES.map((r) => ({ value: r, label: t.adminRole[r] })),
    wide: true,
  },
  {
    name: "password",
    label: t.admin.users.password,
    type: "password",
    hint: "8–72 simvol. Redaktə zamanı boş buraxsanız şifrə dəyişmir.",
    wide: true,
  },
  { name: "isActive", label: t.admin.users.isActive, type: "checkbox" },
];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user: me, allowed } = await adminPageAccess("user.read");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const users = await listAdminUsers();
  const canWrite = can(me.role, "user.write");
  const canDelete = can(me.role, "user.delete");
  const editing = editId ? users.find((u) => u.id === editId) : undefined;
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.users.title}</h1>

      <Notice>
        Rollar: Super admin — hər şey; Admin — məhsullar, müraciətlər, satıcılar, müştərilər və
        məzmun; Redaktor — məhsul və məzmun (silmə yoxdur); Baxış — yalnız oxuma. Satıcı hesabları
        burada deyil, “Satıcılar” bölməsində yaradılır.
      </Notice>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <EntityList empty={t.admin.users.empty}>
            {users.map((u) => (
              <EntityItem
                key={u.id}
                id={u.id}
                title={u.id === me.id ? `${u.fullName} (siz)` : u.fullName}
                sub={
                  <>
                    {u.email}
                    <span className="block">
                      {t.admin.users.lastLogin}:{" "}
                      {u.lastLoginAt ? formatBakuDateTime(u.lastLoginAt) : "—"}
                    </span>
                  </>
                }
                badges={
                  <>
                    <Badge tone={u.role === "SUPERADMIN" ? "gold" : "muted"}>
                      {t.adminRole[u.role]}
                    </Badge>
                    {!u.isActive && <Badge tone="muted">Passiv</Badge>}
                    {u.lockedUntil && u.lockedUntil > now && (
                      <Badge tone="danger" title="Redaktə edib yadda saxlasanız kilid açılır">
                        Kilidli
                      </Badge>
                    )}
                  </>
                }
                editHref={canWrite ? `/admin/users?edit=${u.id}` : undefined}
                deleteAction={canDelete && u.id !== me.id ? deleteAdminUser : undefined}
                confirmMessage={`${u.email} hesabı silinsin?`}
              />
            ))}
          </EntityList>
        </AdminCard>

        {canWrite && (
          <div className={cn("self-start", editing && "order-first xl:order-none")}>
            <AdminCard>
              <EntityForm
                key={editing?.id ?? "new"}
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
          </div>
        )}
      </div>
    </div>
  );
}
