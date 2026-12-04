import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminCard } from "@/components/admin/AdminUI";
import { adminPageAccess } from "@/components/admin/people/guard";
import {
  ActiveBadge,
  Empty,
  NoAccess,
  PageTitle,
  SearchForm,
} from "@/components/admin/people/PageParts";
import { Pagination } from "@/components/shop/Pagination";
import type { RawSearchParams } from "@/lib/searchParams";
import { formatBakuDate, formatPhone } from "@/components/requests/format";
import { searchCustomers } from "@/server/queries/admin-people";

export const dynamic = "force-dynamic";
export const metadata = { title: "Müştərilər" };

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { allowed } = await adminPageAccess("customer.read");
  if (!allowed) return <NoAccess />;

  const raw = await searchParams;
  const query = typeof raw.q === "string" ? raw.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.trunc(Number(raw.page)) || 1);
  const result = await searchCustomers(query, page);
  // Axtarış daraldıqda köhnə səhifə nömrəsi boş siyahı göstərməsin
  if (page > result.totalPages) {
    const params = new URLSearchParams({ page: String(result.totalPages) });
    if (query) params.set("q", query);
    redirect(`/admin/customers?${params}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Müştərilər"
        sub={query ? `${result.total} nəticə` : `${result.total} müştəri`}
      />

      <SearchForm action="/admin/customers" query={query} placeholder="Ad və ya telefon" />

      <AdminCard>
        {result.items.length === 0 ? (
          <Empty>{query ? "Axtarışa uyğun müştəri tapılmadı." : "Hələ müştəri yoxdur."}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {result.items.map((c) => (
              <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="flex flex-col gap-1 hover:bg-sand sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="break-words font-sans text-sm text-gold-deep">
                        {c.fullName}
                      </span>
                      {!c.isActive && <ActiveBadge active={false} />}
                    </span>
                    <span className="mt-0.5 block font-sans text-xs tabular-nums text-ink">
                      {formatPhone(c.phone)}
                    </span>
                  </span>
                  <span className="font-sans text-xs leading-relaxed text-muted sm:text-right">
                    <span className="block">
                      Sorğu: {c._count.requests} · Satıcı: {c.seller?.fullName ?? "yoxdur"}
                    </span>
                    <span className="block">
                      Qeydiyyat: {formatBakuDate(c.createdAt)}
                      {c.lastLoginAt && <> · Son giriş: {formatBakuDate(c.lastLoginAt)}</>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}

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
