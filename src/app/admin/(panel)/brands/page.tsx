import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminBrands } from "@/server/queries/admin";
import { deleteBrand, saveBrand } from "@/server/actions/admin";
import { can } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../products/_lib/guard";
import { EntityItem, EntityList } from "./_components/EntityList";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.brands.title };

const FIELDS: FieldDef[] = [
  { name: "name", label: t.admin.brands.name, type: "text", required: true, wide: true },
  { name: "country", label: t.admin.brands.country, type: "text" },
  { name: "sortOrder", label: t.admin.brands.sortOrder, type: "number" },
  { name: "slug", label: t.admin.products.slug, type: "text", hint: t.admin.products.slugHint, wide: true },
  { name: "logoUrl", label: "Loqo", type: "image" },
  { name: "description", label: t.admin.brands.description, type: "textarea", wide: true },
  { name: "isActive", label: t.admin.products.isActive, type: "checkbox" },
];

export default async function AdminBrandsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("content.read");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const brands = await listAdminBrands();
  const canWrite = can(user.role, "content.write");
  const canDelete = can(user.role, "content.delete");
  const editing = editId ? brands.find((b) => b.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.brands.title}</h1>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <EntityList empty={t.admin.brands.empty}>
            {brands.map((b) => (
              <EntityItem
                key={b.id}
                id={b.id}
                image={b.logoUrl}
                title={b.name}
                sub={[`${b._count.products} məhsul`, b.country].filter(Boolean).join(" · ")}
                badges={!b.isActive && <Badge tone="muted">Passiv</Badge>}
                editHref={canWrite ? `/admin/brands?edit=${b.id}` : undefined}
                // məhsulu olan brend silinmir
                deleteAction={canDelete && b._count.products === 0 ? deleteBrand : undefined}
                confirmMessage={`“${b.name}” brendi silinsin?`}
                note={canDelete && b._count.products > 0 ? t.admin.brands.hasProducts : undefined}
              />
            ))}
          </EntityList>
        </AdminCard>

        {canWrite && (
          // telefonda redaktə forması siyahıdan yuxarıda açılır
          <div className={cn("self-start", editing && "order-first xl:order-none")}>
            <AdminCard>
              <EntityForm
                key={editing?.id ?? "new"}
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
          </div>
        )}
      </div>
    </div>
  );
}
