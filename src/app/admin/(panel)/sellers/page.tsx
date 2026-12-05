import Link from "next/link";
import { Plus } from "lucide-react";
import { AdminCard } from "@/components/admin/AdminUI";
import { CopyButton } from "@/components/admin/people/CopyButton";
import { adminPageAccess } from "@/components/admin/people/guard";
import { ActiveBadge, Empty, NoAccess, PageTitle } from "@/components/admin/people/PageParts";
import { buttonClass, ButtonLink } from "@/components/ui/Button";
import { can } from "@/lib/rbac";
import type { RawSearchParams } from "@/lib/searchParams";
import { getSiteOrigin, listSellersWithStats } from "@/server/queries/admin-people";

export const dynamic = "force-dynamic";
export const metadata = { title: "Satıcılar" };

export default async function AdminSellersPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("seller.read");
  if (!allowed) return <NoAccess />;

  const recent = (await searchParams).period === "30";
  const [sellers, origin] = await Promise.all([
    listSellersWithStats(recent ? 30 : undefined),
    getSiteOrigin(),
  ]);
  const activeCount = sellers.filter((s) => s.isActive).length;

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Satıcılar" sub={`${sellers.length} satıcı, ${activeCount} aktiv`}>
        {can(user.role, "seller.write") && (
          <ButtonLink href="/admin/sellers/new" size="sm">
            <Plus size={13} strokeWidth={1.6} />
            Yeni satıcı
          </ButtonLink>
        )}
      </PageTitle>

      <nav aria-label="Statistika dövrü" className="flex gap-2">
        <Link
          href="/admin/sellers"
          aria-current={!recent ? "true" : undefined}
          className={buttonClass(!recent ? "primary" : "outline", "sm")}
        >
          Bütün dövr
        </Link>
        <Link
          href="/admin/sellers?period=30"
          aria-current={recent ? "true" : undefined}
          className={buttonClass(recent ? "primary" : "outline", "sm")}
        >
          Son 30 gün
        </Link>
      </nav>

      <AdminCard>
        {sellers.length === 0 ? (
          <Empty>Hələ satıcı yoxdur. “Yeni satıcı” düyməsi ilə ilk hesabı yaradın.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {sellers.map((s) => (
              <li
                key={s.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 xl:flex-row xl:items-center xl:gap-6"
              >
                <div className="min-w-0 xl:w-72">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/sellers/${s.id}`}
                      className="break-words font-sans text-sm text-gold-deep hover:underline"
                    >
                      {s.fullName}
                    </Link>
                    {!s.isActive && <ActiveBadge active={false} />}
                  </div>
                  <p className="mt-1 break-all font-sans text-xs text-muted">{s.email}</p>
                  {s.phone && (
                    <a
                      href={`tel:${s.phone}`}
                      className="font-sans text-xs tabular-nums text-muted hover:text-gold-deep"
                    >
                      {s.phone}
                    </a>
                  )}
                </div>

                <dl className="grid flex-1 grid-cols-3 gap-3 sm:grid-cols-5">
                  {[
                    ["Link açılışı", s.stats.visits],
                    ["Sorğu", s.stats.requests],
                    ["Açıq", s.stats.open],
                    ["Təsdiqlənən", s.stats.approved],
                    ["Rəsmiləşən", s.stats.completed],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="break-words font-sans text-[0.6875rem] text-muted">{label}</dt>
                      <dd className="mt-0.5 font-sans text-base tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Deaktiv satıcının linki heç kimi ona bağlamır */}
                  {s.isActive && (
                    <CopyButton text={`${origin}/s/${s.code}`} label="Linki kopyala" />
                  )}
                  <ButtonLink href={`/admin/sellers/${s.id}`} variant="ghost" size="sm">
                    Ətraflı
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
      <p className="font-sans text-[0.75rem] leading-relaxed text-muted">
        “Təsdiqlənən” sayına rəsmiləşdirilmiş sorğular da daxildir.
      </p>
    </div>
  );
}
