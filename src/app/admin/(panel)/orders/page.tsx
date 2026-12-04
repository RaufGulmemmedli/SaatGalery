import Link from "next/link";
import { AdminCard, AdminTable, StatusPill, Td, Tr } from "@/components/admin/AdminUI";
import { Pagination } from "@/components/shop/Pagination";
import { listAdminOrders } from "@/server/queries/admin";
import { ORDER_STATUSES } from "@/lib/validators";
import { formatAzn } from "@/lib/money";
import { formatDateTime } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.orders.title };

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const status = typeof raw.status === "string" ? raw.status : "ALL";
  const page = Number(raw.page) > 0 ? Number(raw.page) : 1;

  const result = await listAdminOrders(status, page);

  const filters = [{ value: "ALL", label: t.admin.orders.filterAll }, ...ORDER_STATUSES.map((s) => ({
    value: s,
    label: t.orderStatus[s],
  }))];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-light">{t.admin.orders.title}</h1>
        <p className="mt-1 font-sans text-xs text-muted">{t.shop.results(result.total)}</p>
      </header>

      <nav className="flex flex-wrap gap-2" aria-label={t.admin.orders.status}>
        {filters.map((f) => (
          <Link
            key={f.value}
            href={f.value === "ALL" ? "/admin/orders" : `/admin/orders?status=${f.value}`}
            className={cn(
              "border px-3.5 py-1.5 font-sans text-[10px] uppercase tracking-[0.14em] transition-colors",
              status === f.value
                ? "border-gold text-gold-deep"
                : "border-line text-muted hover:border-line-strong hover:text-ink",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <AdminCard>
        <AdminTable
          head={[
            t.admin.orders.orderNo,
            t.admin.orders.customer,
            t.admin.orders.date,
            t.admin.orders.payment,
            t.admin.orders.status,
            t.admin.orders.total,
          ]}
          empty={t.admin.orders.empty}
        >
          {result.items.map((o) => (
            <Tr key={o.id}>
              <Td>
                <Link href={`/admin/orders/${o.id}`} className="text-gold-deep hover:underline">
                  {o.orderNo}
                </Link>
                <span className="mt-0.5 block font-sans text-[10px] text-muted">
                  {o._count.items} {t.common.piece}
                </span>
              </Td>
              <Td>
                {o.fullName}
                <span className="mt-0.5 block font-sans text-[10px] text-muted">
                  {o.phone} · {o.city}
                </span>
              </Td>
              <Td className="whitespace-nowrap text-muted">{formatDateTime(o.createdAt)}</Td>
              <Td className="text-muted">{t.paymentMethod[o.paymentMethod]}</Td>
              <Td>
                <StatusPill status={o.status} label={t.orderStatus[o.status]} />
              </Td>
              <Td className="tabular-nums">{formatAzn(o.totalQepik)}</Td>
            </Tr>
          ))}
        </AdminTable>

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          pathname="/admin/orders"
          searchParams={raw}
        />
      </AdminCard>
    </div>
  );
}
