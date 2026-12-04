import Link from "next/link";
import { AdminCard, AdminTable, ConfirmSubmit, Notice, Td, Tr } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminBanners } from "@/server/queries/admin";
import { deleteBanner, saveBanner } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.banners.title };

const SLOT_LABEL: Record<string, string> = {
  HERO: t.admin.banners.slotHero,
  HOME_MID: t.admin.banners.slotHomeMid,
  SHOP_TOP: t.admin.banners.slotShopTop,
};

const FIELDS: FieldDef[] = [
  {
    name: "slot",
    label: t.admin.banners.slot,
    type: "select",
    options: [
      { value: "HERO", label: t.admin.banners.slotHero },
      { value: "HOME_MID", label: t.admin.banners.slotHomeMid },
      { value: "SHOP_TOP", label: t.admin.banners.slotShopTop },
    ],
  },
  { name: "sortOrder", label: t.admin.categories.sortOrder, type: "number" },
  { name: "title", label: t.admin.banners.bannerTitle, type: "text", wide: true },
  { name: "subtitle", label: t.admin.banners.subtitle, type: "textarea", rows: 2, wide: true },
  { name: "imageUrl", label: t.admin.banners.imageUrl, type: "url", wide: true },
  { name: "ctaLabel", label: t.admin.banners.ctaLabel, type: "text" },
  { name: "ctaHref", label: t.admin.banners.ctaHref, type: "text" },
  { name: "isActive", label: t.admin.banners.isActive, type: "checkbox" },
];

export default async function AdminBannersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const [banners, user] = await Promise.all([listAdminBanners(), getSession()]);
  const canWrite = can(user?.role, "content.write");
  const canDelete = can(user?.role, "content.delete");
  const editing = editId ? banners.find((b) => b.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.banners.title}</h1>

      <Notice>
        Ana səhifə hero bölməsi: aktiv HERO banneri varsa onun başlığı, alt başlığı, şəkli və
        düyməsi standart mətni əvəz edir. Banner yoxdursa sayt öz standart hero-sunu göstərir.
      </Notice>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <AdminTable
            head={[t.admin.banners.slot, t.admin.banners.bannerTitle, "", ""]}
            empty={t.admin.banners.empty}
          >
            {banners.map((b) => (
              <Tr key={b.id}>
                <Td className="text-muted">{SLOT_LABEL[b.slot] ?? b.slot}</Td>
                <Td>
                  {b.title ?? "—"}
                  {b.subtitle && (
                    <span className="mt-0.5 block font-sans text-[10px] text-muted">
                      {b.subtitle}
                    </span>
                  )}
                </Td>
                <Td>{!b.isActive && <Badge tone="muted">Passiv</Badge>}</Td>
                <Td className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    {canWrite && (
                      <Link
                        href={`/admin/banners?edit=${b.id}`}
                        className="font-sans text-[10px] uppercase tracking-wider text-muted hover:text-gold-deep"
                      >
                        {t.common.edit}
                      </Link>
                    )}
                    {canDelete && (
                      <form action={deleteBanner}>
                        <input type="hidden" name="id" value={b.id} />
                        <ConfirmSubmit message={t.admin.products.deleteConfirm}>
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
              action={saveBanner}
              fields={FIELDS}
              hiddenId={editing?.id}
              resetHref="/admin/banners"
              title={editing ? t.common.edit : t.admin.banners.new}
              values={
                editing
                  ? {
                      slot: editing.slot,
                      sortOrder: editing.sortOrder,
                      title: editing.title,
                      subtitle: editing.subtitle,
                      imageUrl: editing.imageUrl,
                      ctaLabel: editing.ctaLabel,
                      ctaHref: editing.ctaHref,
                      isActive: editing.isActive,
                    }
                  : { slot: "HERO", isActive: true, sortOrder: 0 }
              }
            />
          </AdminCard>
        )}
      </div>
    </div>
  );
}
