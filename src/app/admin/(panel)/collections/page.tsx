import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminCollections } from "@/server/queries/admin";
import { deleteCollection, saveCollection } from "@/server/actions/admin";
import { can } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../products/_lib/guard";
import { EntityItem, EntityList } from "../brands/_components/EntityList";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.collections.title };

const FIELDS: FieldDef[] = [
  { name: "name", label: t.admin.collections.name, type: "text", required: true, wide: true },
  { name: "tagline", label: t.admin.collections.tagline, type: "text", wide: true },
  { name: "slug", label: t.admin.products.slug, type: "text", hint: t.admin.products.slugHint },
  { name: "sortOrder", label: t.admin.categories.sortOrder, type: "number" },
  { name: "imageUrl", label: "Şəkil", type: "image" },
  { name: "description", label: t.admin.collections.description, type: "textarea", wide: true },
  { name: "isFeatured", label: t.admin.collections.isFeatured, type: "checkbox" },
  { name: "isActive", label: t.admin.products.isActive, type: "checkbox" },
];

export default async function AdminCollectionsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("content.read");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const collections = await listAdminCollections();
  const canWrite = can(user.role, "content.write");
  const canDelete = can(user.role, "content.delete");
  const editing = editId ? collections.find((c) => c.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-light">{t.admin.collections.title}</h1>
        <p className="mt-1.5 font-sans text-xs text-muted">
          Məhsulu kolleksiyaya bağlamaq üçün məhsul redaktə səhifəsindən istifadə edin.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <EntityList empty={t.admin.collections.empty}>
            {collections.map((c) => (
              <EntityItem
                key={c.id}
                id={c.id}
                image={c.imageUrl}
                title={c.name}
                sub={[`${c._count.products} məhsul`, c.tagline].filter(Boolean).join(" · ")}
                badges={
                  <>
                    {c.isFeatured && <Badge tone="gold">Ana səhifə</Badge>}
                    {!c.isActive && <Badge tone="muted">Passiv</Badge>}
                  </>
                }
                editHref={canWrite ? `/admin/collections?edit=${c.id}` : undefined}
                deleteAction={canDelete ? deleteCollection : undefined}
                confirmMessage={`“${c.name}” kolleksiyası silinsin? Məhsullar silinmir.`}
              />
            ))}
          </EntityList>
        </AdminCard>

        {canWrite && (
          <div className={cn("self-start", editing && "order-first xl:order-none")}>
            <AdminCard>
              <EntityForm
                key={editing?.id ?? "new"}
                action={saveCollection}
                fields={FIELDS}
                hiddenId={editing?.id}
                resetHref="/admin/collections"
                title={editing ? t.common.edit : t.admin.collections.new}
                values={
                  editing
                    ? {
                        name: editing.name,
                        slug: editing.slug,
                        tagline: editing.tagline,
                        imageUrl: editing.imageUrl,
                        sortOrder: editing.sortOrder,
                        isFeatured: editing.isFeatured,
                        isActive: editing.isActive,
                        description: editing.description,
                      }
                    : { isActive: true, isFeatured: true, sortOrder: 0 }
                }
              />
            </AdminCard>
          </div>
        )}
      </div>
    </div>
  );
}
