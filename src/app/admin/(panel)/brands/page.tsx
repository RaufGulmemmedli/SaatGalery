import Link from "next/link";
import { AdminCard, AdminTable, ConfirmSubmit, Td, Tr } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminBrands } from "@/server/queries/admin";
import { deleteBrand, saveBrand } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.brands.title };

const FIELDS: FieldDef[] = [
  { name: "name", label: t.admin.brands.name, type: "text", required: true },
  { name: "slug", label: t.admin.products.slug, type: "text", hint: t.admin.products.slugHint },
  { name: "country", label: t.admin.brands.country, type: "text" },
  { name: "logoUrl", label: t.admin.brands.logoUrl, type: "url" },
  { name: "sortOrder", label: t.admin.brands.sortOrder, type: "number" },
  { name: "isActive", label: t.admin.products.isActive, type: "checkbox" },
  { name: "description", label: t.admin.brands.description, type: "textarea", wide: true },
];

export default async function AdminBrandsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const [brands, user] = await Promise.all([listAdminBrands(), getSession()]);
  const canWrite = can(user?.role, "content.write");
  const canDelete = can(user?.role, "content.delete");
  const editing = editId ? brands.find((b) => b.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.brands.title}</h1>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <AdminTable
            head={[t.admin.brands.name, t.admin.brands.country, "Məhsul", "", ""]}
            empty={t.admin.brands.empty}
          >
            {brands.map((b) => (
              <Tr key={b.id}>
                <Td>
                  {b.name}
                  <span className="mt-0.5 block font-sans text-[10px] text-muted">/{b.slug}</span>
                </Td>
                <Td className="text-muted">{b.country ?? "—"}</Td>
                <Td className="tabular-nums">{b._count.products}</Td>
                <Td>
                  <span className="flex gap-1">
                    {!b.isActive && <Badge tone="muted">Passiv</Badge>}
                    {b.isDemo && <Badge tone="demo">{t.common.demo}</Badge>}
                  </span>
                </Td>
                <Td className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    {canWrite && (
                      <Link
                        href={`/admin/brands?edit=${b.id}`}
                        className="font-sans text-[10px] uppercase tracking-wider text-muted hover:text-gold-deep"
                      >
                        {t.common.edit}
                      </Link>
                    )}
                    {canDelete && b._count.products === 0 && (
                      <form action={deleteBrand}>
                        <input type="hidden" name="id" value={b.id} />
                        <ConfirmSubmit message={`${b.name} — ${t.admin.products.deleteConfirm}`}>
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
              action={saveBrand}
              fields={FIELDS}
              hiddenId={editing?.id}
              resetHref="/admin/brands"
              title={editing ? t.common.edit : t.admin.brands.new}
              values={
                editing
                  ? {
                      name: editing.name,
                      slug: editing.slug,
                      country: editing.country,
                      logoUrl: editing.logoUrl,
                      sortOrder: editing.sortOrder,
                      isActive: editing.isActive,
                      description: editing.description,
                    }
                  : { isActive: true, sortOrder: 0 }
              }
            />
          </AdminCard>
        )}
      </div>
    </div>
  );
}
