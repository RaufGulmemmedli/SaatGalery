import Link from "next/link";
import { AdminCard, AdminTable, ConfirmSubmit, Td, Tr } from "@/components/admin/AdminUI";
import { EntityForm, type FieldDef } from "@/components/admin/EntityForm";
import { Badge } from "@/components/ui/Primitives";
import { listAdminDiscounts } from "@/server/queries/admin";
import { deleteDiscount, saveDiscount } from "@/server/actions/admin";
import { getSession, can } from "@/lib/auth";
import { formatAzn } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.discounts.title };

const FIELDS: FieldDef[] = [
  { name: "code", label: t.admin.discounts.code, type: "text", required: true },
  {
    name: "type",
    label: t.admin.discounts.type,
    type: "select",
    options: [
      { value: "PERCENT", label: t.admin.discounts.typePercent },
      { value: "FIXED", label: t.admin.discounts.typeFixed },
    ],
  },
  { name: "value", label: t.admin.discounts.value, type: "number", required: true },
  { name: "minSubtotalAzn", label: t.admin.discounts.minSubtotal, type: "number", step: "0.01" },
  { name: "maxUses", label: t.admin.discounts.maxUses, type: "number" },
  { name: "startsAt", label: t.admin.discounts.startsAt, type: "date" },
  { name: "endsAt", label: t.admin.discounts.endsAt, type: "date" },
  { name: "isActive", label: t.admin.discounts.isActive, type: "checkbox" },
];

function toDateInput(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

export default async function AdminDiscountsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const editId = typeof raw.edit === "string" ? raw.edit : undefined;

  const [discounts, user] = await Promise.all([listAdminDiscounts(), getSession()]);
  const canWrite = can(user?.role, "discount.write");
  const canDelete = can(user?.role, "discount.delete");
  const editing = editId ? discounts.find((d) => d.id === editId) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-light">{t.admin.discounts.title}</h1>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard>
          <AdminTable
            head={[
              t.admin.discounts.code,
              t.admin.discounts.value,
              t.admin.discounts.minSubtotal,
              t.admin.discounts.usedCount,
              "",
              "",
            ]}
            empty={t.admin.discounts.empty}
          >
            {discounts.map((d) => (
              <Tr key={d.id}>
                <Td className="font-mono text-gold-deep">{d.code}</Td>
                <Td className="tabular-nums">
                  {d.type === "PERCENT" ? `${d.value}%` : formatAzn(d.value)}
                </Td>
                <Td className="tabular-nums text-muted">
                  {d.minSubtotal > 0 ? formatAzn(d.minSubtotal) : "—"}
                </Td>
                <Td className="tabular-nums">
                  {d.usedCount}
                  {d.maxUses ? ` / ${d.maxUses}` : ""}
                </Td>
                <Td>
                  <span className="flex flex-col gap-1">
                    {!d.isActive && <Badge tone="muted">Passiv</Badge>}
                    {(d.startsAt || d.endsAt) && (
                      <span className="font-sans text-[10px] text-muted">
                        {d.startsAt ? formatDate(d.startsAt) : "…"} –{" "}
                        {d.endsAt ? formatDate(d.endsAt) : "…"}
                      </span>
                    )}
                  </span>
                </Td>
                <Td className="text-right">
                  <span className="flex items-center justify-end gap-3">
                    {canWrite && (
                      <Link
                        href={`/admin/discounts?edit=${d.id}`}
                        className="font-sans text-[10px] uppercase tracking-wider text-muted hover:text-gold-deep"
                      >
                        {t.common.edit}
                      </Link>
                    )}
                    {canDelete && (
                      <form action={deleteDiscount}>
                        <input type="hidden" name="id" value={d.id} />
                        <ConfirmSubmit message={`${d.code} — ${t.admin.products.deleteConfirm}`}>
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
              action={saveDiscount}
              fields={FIELDS}
              hiddenId={editing?.id}
              resetHref="/admin/discounts"
              title={editing ? t.common.edit : t.admin.discounts.new}
              values={
                editing
                  ? {
                      code: editing.code,
                      type: editing.type,
                      value: editing.type === "PERCENT" ? editing.value : editing.value / 100,
                      minSubtotalAzn: editing.minSubtotal ? editing.minSubtotal / 100 : "",
                      maxUses: editing.maxUses,
                      startsAt: toDateInput(editing.startsAt),
                      endsAt: toDateInput(editing.endsAt),
                      isActive: editing.isActive,
                    }
                  : { type: "PERCENT", isActive: true }
              }
            />
          </AdminCard>
        )}
      </div>
    </div>
  );
}
