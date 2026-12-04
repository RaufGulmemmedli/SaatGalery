import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminBanners } from "@/server/queries/admin";
import { deleteBanner, saveBanner } from "@/server/actions/admin";
import { can } from "@/lib/auth";
import { cn } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";
import { adminPageAccess } from "../products/_lib/guard";
import { EntityItem, EntityList } from "../brands/_components/EntityList";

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
    // Vitrin hazırda yalnız HERO bannerini göstərir — admin bunu seçərkən görsün
    options: Object.entries(SLOT_LABEL).map(([value, label]) => ({
      value,
      label: value === "HERO" ? label : `${label} (hazırda saytda göstərilmir)`,
    })),
  },
  { name: "sortOrder", label: t.admin.categories.sortOrder, type: "number" },
  { name: "title", label: t.admin.banners.bannerTitle, type: "text", wide: true },
  { name: "subtitle", label: t.admin.banners.subtitle, type: "textarea", rows: 2, wide: true },
  { name: "imageUrl", label: t.admin.banners.imageUrl, type: "image" },
  { name: "ctaLabel", label: t.admin.banners.ctaLabel, type: "text" },
  { name: "ctaHref", label: t.admin.banners.ctaHref, type: "text", hint: "Məs. /shop" },
  { name: "isActive", label: t.admin.banners.isActive, type: "checkbox" },
];

export default async function AdminBannersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("content.read");
  if (!allowed) return <Notice tone="error">{t.admin.noPermission}</Notice>;

  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const banners = await listAdminBanners();
  const canWrite = can(user.role, "content.write");
  const canDelete = can(user.role, "content.delete");
  const editing = editId ? banners.find((b) => b.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.banners.title}</h1>

      <Notice>
        Ana səhifənin əsas bölməsi: aktiv “{t.admin.banners.slotHero}” banneri varsa onun başlığı,
        alt başlığı, şəkli və düyməsi standart mətni əvəz edir. Banner yoxdursa sayt öz standart
        görünüşünü göstərir.
      </Notice>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <EntityList empty={t.admin.banners.empty}>
            {banners.map((b) => (
              <EntityItem
                key={b.id}
                id={b.id}
                image={b.imageUrl}
                title={b.title ?? "Başlıqsız"}
                sub={[SLOT_LABEL[b.slot] ?? b.slot, b.subtitle].filter(Boolean).join(" · ")}
                badges={!b.isActive && <Badge tone="muted">Passiv</Badge>}
                editHref={canWrite ? `/admin/banners?edit=${b.id}` : undefined}
                deleteAction={canDelete ? deleteBanner : undefined}
                confirmMessage="Banner silinsin?"
              />
            ))}
          </EntityList>
        </AdminCard>

        {canWrite && (
          <div className={cn("self-start", editing && "order-first xl:order-none")}>
            <AdminCard>
              <EntityForm
                key={editing?.id ?? "new"}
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
          </div>
        )}
      </div>
    </div>
  );
}
