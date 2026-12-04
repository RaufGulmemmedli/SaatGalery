import Link from "next/link";
import { AdminCard, AdminTable, ConfirmSubmit, Td, Tr } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminCategories } from "@/server/queries/admin";
import { deleteCategory, saveCategory } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.categories.title };

const FIELDS: FieldDef[] = [
  { name: "name", label: t.admin.categories.name, type: "text", required: true },
  { name: "slug", label: t.admin.products.slug, type: "text", hint: t.admin.products.slugHint },
  { name: "imageUrl", label: t.admin.categories.imageUrl, type: "url" },
  { name: "sortOrder", label: t.admin.categories.sortOrder, type: "number" },
  { name: "isActive", label: t.admin.products.isActive, type: "checkbox" },
  { name: "description", label: t.admin.categories.description, type: "textarea", wide: true },
];

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const [categories, user] = await Promise.all([listAdminCategories(), getSession()]);
  const canWrite = can(user?.role, "content.write");
  const canDelete = can(user?.role, "content.delete");
  const editing = editId ? categories.find((c) => c.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.categories.title}</h1>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <AdminTable
            head={[t.admin.categories.name, "Məhsul", "", ""]}
            empty={t.admin.categories.empty}
          >
            {categories.map((c) => (
              <Tr key={c.id}>
                <Td>
                  {c.name}
                  <span className="mt-0.5 block font-sans text-[10px] text-muted">/{c.slug}</span>
                </Td>
                <Td className="tabular-nums">{c._count.products}</Td>
                <Td>
                  <span className="flex gap-1">
                    {!c.isActive && <Badge tone="muted">Passiv</Badge>}
                    {c.isDemo && <Badge tone="demo">{t.common.demo}</Badge>}
                  </span>
                </Td>
                <Td className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    {canWrite && (
                      <Link
                        href={`/admin/categories?edit=${c.id}`}
                        className="font-sans text-[10px] uppercase tracking-wider text-muted hover:text-gold-deep"
                      >
                        {t.common.edit}
                      </Link>
                    )}
                    {canDelete && c._count.products === 0 && (
                      <form action={deleteCategory}>
                        <input type="hidden" name="id" value={c.id} />
                        <ConfirmSubmit message={`${c.name} — ${t.admin.products.deleteConfirm}`}>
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
              action={saveCategory}
              fields={FIELDS}
              hiddenId={editing?.id}
              resetHref="/admin/categories"
              title={editing ? t.common.edit : t.admin.categories.new}
              values={
                editing
                  ? {
                      name: editing.name,
                      slug: editing.slug,
                      imageUrl: editing.imageUrl,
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
