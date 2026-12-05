import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AdminCard, Notice, StatTile } from "@/components/admin/AdminUI";
import { adminPageAccess } from "@/components/admin/people/guard";
import { Empty, NoAccess, PageTitle } from "@/components/admin/people/PageParts";
import { RequestList } from "@/components/admin/people/RequestList";
import { Pagination } from "@/components/shop/Pagination";
import { can } from "@/lib/rbac";
import { hasDatabaseUrl } from "@/lib/prisma";
import type { RawSearchParams } from "@/lib/searchParams";
import { cn } from "@/lib/utils";
import {
  getCatalogOverview,
  getRequestOverview,
  getTopSellers,
  listLowStockProducts,
  listRequestGroup,
} from "@/server/queries/admin-people";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: "İcmal" };

function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-gold-deep"
    >
      {children}
    </Link>
  );
}

function StatLink({
  href,
  label,
  value,
  hint,
  alert,
}: {
  href: string;
  label: string;
  value: number;
  hint?: string;
  /** Diqqət tələb edir */
  alert?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "block min-w-0 transition-opacity hover:opacity-80",
        alert && value > 0 && "[&>div]:border-gold",
      )}
    >
      <StatTile label={label} value={String(value)} hint={hint} />
    </Link>
  );
}

/** Kartdan açılan tam siyahılar: `/admin?list=…` — kartdakı say ilə eyni şərt */
const LISTS = {
  unassigned: {
    title: "Təyin edilməyib (açıq)",
    permission: "request.read",
    empty: "Təyin edilməmiş açıq sorğu yoxdur.",
  },
  "in-progress": {
    title: "İcrada olan sorğular",
    permission: "request.read",
    empty: "İcrada olan sorğu yoxdur.",
  },
  "low-stock": {
    title: "Ehtiyatı azalan məhsullar",
    permission: "product.read",
    empty: "Ehtiyatı azalan məhsul yoxdur.",
  },
} as const;

type ListKey = keyof typeof LISTS;

const listHref = (key: ListKey) => `/admin?list=${key}`;

async function DashboardList({
  list,
  page,
  canEditProducts,
}: {
  list: ListKey;
  page: number;
  canEditProducts: boolean;
}) {
  const { title, empty } = LISTS[list];
  const result =
    list === "low-stock"
      ? { kind: "products" as const, ...(await listLowStockProducts(page)) }
      : { kind: "requests" as const, ...(await listRequestGroup(list, page)) };
  // Say azalanda köhnə səhifə nömrəsi sonuncu səhifəyə yönləndirilir
  if (page > result.totalPages) redirect(`${listHref(list)}&page=${result.totalPages}`);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title={title}
        sub={`Cəmi: ${result.total}`}
        back={{ href: "/admin", label: "İcmal" }}
      />
      <AdminCard className="max-w-3xl">
        {result.kind === "requests" ? (
          <RequestList items={result.items} canOpen empty={empty} />
        ) : result.items.length === 0 ? (
          <Empty>{empty}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {result.items.map((p) => {
              const body = (
                <>
                  <span className="min-w-0 break-words font-sans text-sm text-ink">
                    <span className="block text-[0.75rem] text-muted">{p.brand.name}</span>
                    {p.model}
                  </span>
                  <span className="shrink-0 font-sans text-xs tabular-nums text-amber-700">
                    Ehtiyat: {p.stock}
                  </span>
                </>
              );
              const row = "flex min-h-11 items-center justify-between gap-3 py-3";
              return (
                <li key={p.id}>
                  {canEditProducts ? (
                    <Link href={`/admin/products/${p.id}`} className={cn(row, "hover:bg-sand")}>
                      {body}
                    </Link>
                  ) : (
                    <div className={row}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </AdminCard>
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        pathname="/admin"
        searchParams={{ list }}
      />
    </div>
  );
}

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("dashboard.read");
  if (!allowed) return <NoAccess />;
  if (!hasDatabaseUrl) return <Notice tone="error">{t.errors.dbUnavailable}</Notice>;

  const raw = await searchParams;
  const list = (Object.keys(LISTS) as ListKey[]).find((key) => key === raw.list);
  if (list) {
    if (!can(user.role, LISTS[list].permission)) return <NoAccess />;
    return (
      <DashboardList
        list={list}
        page={Math.max(1, Math.trunc(Number(raw.page)) || 1)}
        canEditProducts={can(user.role, "product.write")}
      />
    );
  }

  const canRequests = can(user.role, "request.read");
  const canSellers = can(user.role, "seller.read");
  const canProducts = can(user.role, "product.read");

  const [requests, sellers, catalog] = await Promise.all([
    canRequests ? getRequestOverview() : null,
    canSellers ? getTopSellers() : null,
    canProducts ? getCatalogOverview() : null,
  ]);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <PageTitle
        title="İcmal"
        sub={`${t.admin.loggedInAs} ${user.fullName} · ${t.adminRole[user.role]}`}
      />

      {requests && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatLink
            href="/admin/requests?status=NEW"
            label="Yeni sorğu"
            value={requests.newCount}
            alert
          />
          <StatLink
            href={listHref("unassigned")}
            label="Təyin edilməyib (açıq)"
            value={requests.unassignedCount}
            alert
          />
          <StatLink
            href={listHref("in-progress")}
            label="İcrada olan"
            value={requests.inProgressCount}
          />
          <StatLink
            href="/admin/requests?due=1"
            label="Gecikən zəng"
            value={requests.overdueCount}
            alert
          />
        </div>
      )}

      {requests && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <AdminCard
            title="Gecikən zəng xatırlatmaları"
            action={
              requests.overdueCount > requests.overdue.length && (
                <CardLink href="/admin/requests?due=1">
                  Hamısı ({requests.overdueCount})
                </CardLink>
              )
            }
          >
            <RequestList
              items={requests.overdue}
              canOpen
              showCall
              empty="Gecikən zəng yoxdur."
            />
          </AdminCard>

          <AdminCard
            title="Satıcı təyin edilməli"
            action={
              requests.unassignedCount > 0 && (
                <CardLink href={listHref("unassigned")}>
                  Hamısı ({requests.unassignedCount})
                </CardLink>
              )
            }
          >
            <RequestList
              items={requests.unassigned}
              canOpen
              showSeller={false}
              empty="Təyin edilməmiş açıq sorğu yoxdur."
            />
          </AdminCard>

          <AdminCard
            title="Son sorğular"
            action={<CardLink href="/admin/requests">{t.common.viewAll}</CardLink>}
          >
            <RequestList items={requests.recent} canOpen empty="Hələ sorğu yoxdur." />
          </AdminCard>

          {sellers && (
            <AdminCard
              title={`Ən yaxşı satıcılar · ${sellers.activeCount} aktiv`}
              action={<CardLink href="/admin/sellers">{t.common.viewAll}</CardLink>}
            >
              {sellers.top.length === 0 ? (
                <Empty>Hələ satıcı statistikası yoxdur.</Empty>
              ) : (
                <ol className="divide-y divide-line">
                  {sellers.top.map((s, i) => (
                    <li key={s.id} className="py-3 first:pt-0 last:pb-0">
                      <Link href={`/admin/sellers/${s.id}`} className="block hover:bg-sand">
                        <p className="break-words font-sans text-sm text-ink">
                          <span className="mr-2 tabular-nums text-muted">{i + 1}.</span>
                          {s.fullName}
                          {!s.isActive && <span className="ml-2 text-xs text-muted">(deaktiv)</span>}
                        </p>
                        <p className="mt-1 font-sans text-xs leading-relaxed text-muted">
                          Rəsmiləşən: {s.stats.completed} · Təsdiqlənən: {s.stats.approved} · Sorğu:{" "}
                          {s.stats.requests} · Link açılışı: {s.stats.visits}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </AdminCard>
          )}
        </div>
      )}

      {catalog && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatLink
            href="/admin/products"
            label="Məhsul"
            value={catalog.totalProducts}
            hint={`Aktiv: ${catalog.activeProducts}`}
          />
          <StatLink
            href={listHref("low-stock")}
            label="Ehtiyatı azalan"
            value={catalog.lowStock}
          />
        </div>
      )}
    </div>
  );
}
