import Link from "next/link";
import { AdminCard, AdminTable, StatTile, StatusPill, Td, Tr, Notice } from "@/components/admin/AdminUI";
import { getDashboardStats } from "@/server/queries/admin";
import { getSession, can } from "@/lib/auth";
import { formatAzn } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { hasDatabaseUrl } from "@/lib/prisma";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await getSession();

  if (!hasDatabaseUrl) {
    return <Notice tone="error">{t.errors.dbUnavailable}</Notice>;
  }

  const stats = await getDashboardStats();

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-display text-3xl font-light">{t.admin.dashboard.title}</h1>
        <p className="mt-1.5 font-sans text-xs text-muted">
          {t.admin.loggedInAs} {user?.fullName} · {user ? t.adminRole[user.role] : ""}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile label={t.admin.dashboard.totalOrders} value={String(stats.orderCount)} />
        <StatTile
          label={t.admin.dashboard.revenue}
          value={formatAzn(stats.revenueQepik)}
          hint={t.admin.dashboard.revenueNote}
        />
        <StatTile label={t.admin.dashboard.pendingOrders} value={String(stats.pendingCount)} />
        <StatTile label={t.admin.dashboard.products} value={String(stats.productCount)} />
        <StatTile label={t.admin.dashboard.lowStock} value={String(stats.lowStock)} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <AdminCard
          title={t.admin.dashboard.recentOrders}
          action={
            can(user?.role, "order.read") && (
              <Link
                href="/admin/orders"
                className="font-sans text-[10px] uppercase tracking-[0.16em] text-muted hover:text-gold-deep"
              >
                {t.common.viewAll}
              </Link>
            )
          }
        >
          <AdminTable
            head={[
              t.admin.orders.orderNo,
              t.admin.orders.customer,
              t.admin.orders.date,
              t.admin.orders.status,
              t.admin.orders.total,
            ]}
            empty={t.admin.orders.empty}
          >
            {stats.recentOrders.map((o) => (
              <Tr key={o.id}>
                <Td>
                  <Link href={`/admin/orders/${o.id}`} className="text-gold-deep hover:underline">
                    {o.orderNo}
                  </Link>
                </Td>
                <Td>{o.fullName}</Td>
                <Td className="text-muted">{formatDate(o.createdAt)}</Td>
                <Td>
                  <StatusPill status={o.status} label={t.orderStatus[o.status]} />
                </Td>
                <Td className="tabular-nums">{formatAzn(o.totalQepik)}</Td>
              </Tr>
            ))}
          </AdminTable>
        </AdminCard>

        <AdminCard title={t.admin.dashboard.topProducts}>
          <AdminTable
            head={[t.admin.products.model, "Satış", t.admin.products.price]}
            empty={t.admin.dashboard.noData}
          >
            {stats.topProducts.map((p) => (
              <Tr key={p.id}>
                <Td>
                  <Link href={`/admin/products/${p.id}`} className="hover:text-gold-deep">
                    <span className="block text-[10px] uppercase tracking-wider text-muted">
                      {p.brand.name}
                    </span>
                    {p.model}
                  </Link>
                </Td>
                <Td className="tabular-nums">{p.salesCount}</Td>
                <Td className="tabular-nums">{formatAzn(p.priceQepik)}</Td>
              </Tr>
            ))}
          </AdminTable>
        </AdminCard>
      </div>
    </div>
  );
}
