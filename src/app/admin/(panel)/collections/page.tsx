import Link from "next/link";
import { AdminCard, AdminTable, ConfirmSubmit, Td, Tr } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminCollections } from "@/server/queries/admin";
import { deleteCollection, saveCollection } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.collections.title };

const FIELDS: FieldDef[] = [
  { name: "name", label: t.admin.collections.name, type: "text", required: true },
  { name: "slug", label: t.admin.products.slug, type: "text", hint: t.admin.products.slugHint },
  { name: "tagline", label: t.admin.collections.tagline, type: "text", wide: true },
  { name: "imageUrl", label: t.admin.collections.imageUrl, type: "url" },
  { name: "sortOrder", label: t.admin.categories.sortOrder, type: "number" },
  { name: "isFeatured", label: t.admin.collections.isFeatured, type: "checkbox" },
  { name: "isActive", label: t.admin.products.isActive, type: "checkbox" },
  { name: "description", label: t.admin.collections.description, type: "textarea", wide: true },
];

export default async function AdminCollectionsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const [collections, user] = await Promise.all([listAdminCollections(), getSession()]);
  const canWrite = can(user?.role, "content.write");
  const canDelete = can(user?.role, "content.delete");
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
          <AdminTable
            head={[t.admin.collections.name, "Məhsul", "", ""]}
            empty={t.admin.collections.empty}
          >
            {collections.map((c) => (
              <Tr key={c.id}>
                <Td>
                  {c.name}
                  <span className="mt-0.5 block font-sans text-[10px] text-muted">
                    /{c.slug}
                    {c.tagline ? ` · ${c.tagline}` : ""}
                  </span>
                </Td>
                <Td className="tabular-nums">{c._count.products}</Td>
                <Td>
                  <span className="flex flex-wrap gap-1">
                    {c.isFeatured && <Badge tone="gold">Ana səhifə</Badge>}
                    {!c.isActive && <Badge tone="muted">Passiv</Badge>}
                    {c.isDemo && <Badge tone="demo">{t.common.demo}</Badge>}
                  </span>
                </Td>
                <Td className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    {canWrite && (
                      <Link
                        href={`/admin/collections?edit=${c.id}`}
                        className="font-sans text-[10px] uppercase tracking-wider text-muted hover:text-gold-deep"
                      >
                        {t.common.edit}
                      </Link>
                    )}
                    {canDelete && (
                      <form action={deleteCollection}>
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
        )}
      </div>
    </div>
  );
}
