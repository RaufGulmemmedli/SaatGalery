import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminCategories } from "@/server/queries/admin";
import { deleteCategory, saveCategory } from "@/server/actions/admin";
import { can } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../products/_lib/guard";
import { EntityItem, EntityList } from "../brands/_components/EntityList";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.categories.title };

const FIELDS: FieldDef[] = [
  { name: "name", label: t.admin.categories.name, type: "text", required: true, wide: true },
  { name: "slug", label: t.admin.products.slug, type: "text", hint: t.admin.products.slugHint },
  { name: "sortOrder", label: t.admin.categories.sortOrder, type: "number" },
  { name: "imageUrl", label: "Şəkil", type: "image" },
  { name: "description", label: t.admin.categories.description, type: "textarea", wide: true },
  { name: "isActive", label: t.admin.products.isActive, type: "checkbox" },
];

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("content.read");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const categories = await listAdminCategories();
  const canWrite = can(user.role, "content.write");
  const canDelete = can(user.role, "content.delete");
  const editing = editId ? categories.find((c) => c.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.categories.title}</h1>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <EntityList empty={t.admin.categories.empty}>
            {categories.map((c) => (
              <EntityItem
                key={c.id}
                id={c.id}
                image={c.imageUrl}
                title={c.name}
                sub={`${c._count.products} məhsul · /${c.slug}`}
                badges={!c.isActive && <Badge tone="muted">Passiv</Badge>}
                editHref={canWrite ? `/admin/categories?edit=${c.id}` : undefined}
                deleteAction={canDelete && c._count.products === 0 ? deleteCategory : undefined}
                confirmMessage={`“${c.name}” kateqoriyası silinsin?`}
                note={canDelete && c._count.products > 0 ? t.admin.categories.hasProducts : undefined}
              />
            ))}
          </EntityList>
        </AdminCard>

        {canWrite && (
          <div className={cn("self-start", editing && "order-first xl:order-none")}>
            <AdminCard>
              <EntityForm
                key={editing?.id ?? "new"}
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
          </div>
        )}
      </div>
    </div>
  );
}
