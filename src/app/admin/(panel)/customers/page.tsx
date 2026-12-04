import { AdminCard, AdminTable, Td, Tr } from "@/components/admin/AdminUI";
import { Pagination } from "@/components/shop/Pagination";
import { listCustomers } from "@/server/queries/admin";
import { formatAzn } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import type { RawSearchParams } from "@/lib/searchParams";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";
export const metadata = { title: t.admin.customers.title };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const page = Number(raw.page) > 0 ? Number(raw.page) : 1;
  const result = await listCustomers(page);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-light">{t.admin.customers.title}</h1>
        <p className="mt-1 font-sans text-xs text-muted">{t.shop.results(result.total)}</p>
      </header>

      <AdminCard>
        <AdminTable
          head={[
            t.admin.customers.name,
            t.admin.customers.phone,
            t.admin.customers.email,
            t.admin.customers.city,
            t.admin.customers.orders,
            t.admin.customers.spent,
            "",
          ]}
          empty={t.admin.customers.empty}
        >
          {result.items.map((c) => (
            <Tr key={c.id}>
              <Td>{c.fullName}</Td>
              <Td>
                <a href={`tel:${c.phone}`} className="hover:text-gold-deep">
                  {c.phone}
                </a>
              </Td>
              <Td className="text-muted">
                {c.email ? (
                  <a href={`mailto:${c.email}`} className="hover:text-gold-deep">
                    {c.email}
                  </a>
                ) : (
                  "—"
                )}
              </Td>
              <Td className="text-muted">{c.city ?? "—"}</Td>
              <Td className="tabular-nums">{c.orderCount}</Td>
              <Td className="tabular-nums">{formatAzn(c.spentQepik)}</Td>
              <Td className="whitespace-nowrap text-muted">{formatDate(c.createdAt)}</Td>
            </Tr>
          ))}
        </AdminTable>

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          pathname="/admin/customers"
          searchParams={raw}
        />
      </AdminCard>
    </div>
  );
}
