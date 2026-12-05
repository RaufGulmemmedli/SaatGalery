import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminCard, Notice, StatTile } from "@/components/admin/AdminUI";
import {
  ActiveToggleForm,
  MoveRequestsForm,
  PasswordResetForm,
} from "@/components/admin/people/AccountForms";
import { adminPageAccess } from "@/components/admin/people/guard";
import { ActiveBadge, NoAccess, PageTitle } from "@/components/admin/people/PageParts";
import { RequestList } from "@/components/admin/people/RequestList";
import { CopyButton } from "@/components/admin/people/CopyButton";
import { SellerForm } from "@/components/admin/people/SellerForm";
import { SellerLink } from "@/components/admin/people/SellerLink";
import { t } from "@/lib/i18n";
import { can } from "@/lib/rbac";
import { formatBakuDate, formatBakuDateTime } from "@/components/requests/format";
import {
  getSellerDetail,
  getSiteOrigin,
  listActiveSellerOptions,
  listSellerCodes,
} from "@/server/queries/admin-people";

export const dynamic = "force-dynamic";
export const metadata = { title: "Satıcı" };

export default async function AdminSellerPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, allowed } = await adminPageAccess("seller.read");
  if (!allowed) return <NoAccess />;

  const { id } = await params;
  const [detail, origin, codes, others] = await Promise.all([
    getSellerDetail(id),
    getSiteOrigin(),
    listSellerCodes(),
    listActiveSellerOptions(id),
  ]);
  if (!detail) notFound();

  const { seller, codeLocked, total, last30, recent } = detail;
  const canWrite = can(user.role, "seller.write");
  const canSeeRequests = can(user.role, "request.read");
  const canMove = canWrite && can(user.role, "request.write");
  const locked = seller.lockedUntil && seller.lockedUntil > new Date();

  const stats = [
    ["Link açılışı", "visits"],
    ["Sorğu", "requests"],
    ["Təsdiqlənən", "approved"],
    ["Rəsmiləşən", "completed"],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title={seller.fullName}
        back={{ href: "/admin/sellers", label: "Satıcılar" }}
        sub={
          <>
            Yaradılıb: {formatBakuDate(seller.createdAt)} · Son giriş:{" "}
            {seller.lastLoginAt ? formatBakuDateTime(seller.lastLoginAt) : "hələ daxil olmayıb"}
          </>
        }
      >
        <ActiveBadge active={seller.isActive} />
      </PageTitle>

      {!seller.isActive && total.open > 0 && (
        <Notice tone="warn">
          Bu satıcı deaktivdir, amma {total.open} açıq sorğusu var. Onları başqa satıcıya köçürün.
        </Notice>
      )}
      {locked && (
        <Notice tone="warn">
          Çox sayda səhv cəhdə görə hesab {formatBakuDateTime(seller.lockedUntil as Date)} tarixinədək
          kilidlidir. Şifrəni yeniləsəniz kilid açılacaq.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(([label, key]) => (
          <StatTile
            key={key}
            label={label}
            value={String(total[key])}
            hint={`Son 30 gün: ${last30[key]}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <AdminCard title="Satış linki">
            {seller.isActive ? (
              <SellerLink origin={origin} code={seller.code} />
            ) : (
              <p className="font-sans text-sm text-muted">
                Satıcı deaktiv olduğu üçün linki sorğu qəbul etmir.
              </p>
            )}
          </AdminCard>

          {seller.isActive && (
            <AdminCard title="Kredit müraciət forması linki">
              <div className="flex flex-col items-start gap-3">
                <p className="w-full break-all border border-line bg-sand px-4 py-3 font-sans text-sm">
                  {`${origin}/muraciet/${seller.code}`}
                </p>
                <CopyButton text={`${origin}/muraciet/${seller.code}`} label="Linki kopyala" />
              </div>
            </AdminCard>
          )}

          <AdminCard
            title="Son sorğular"
            action={
              canSeeRequests && (
                <Link
                  href={`/admin/requests?seller=${seller.id}`}
                  className="font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-gold-deep"
                >
                  {t.common.viewAll}
                </Link>
              )
            }
          >
            <RequestList
              items={recent}
              canOpen={canSeeRequests}
              showSeller={false}
              empty="Bu satıcının hələ sorğusu yoxdur."
            />
          </AdminCard>
        </div>

        {canWrite && (
          <div className="flex min-w-0 flex-col gap-6">
            <AdminCard title="Məlumatlar">
              <SellerForm
                key={seller.id}
                seller={{
                  id: seller.id,
                  fullName: seller.fullName,
                  email: seller.email,
                  phone: seller.phone,
                  code: seller.code,
                }}
                takenCodes={codes.filter((c) => c !== seller.code)}
                origin={origin}
                codeLocked={codeLocked}
              />
            </AdminCard>

            <AdminCard title="Şifrəni yenilə">
              <PasswordResetForm
                key={seller.id}
                kind="seller"
                id={seller.id}
                loginLines={[`Satıcı girişi: ${origin}/seller/login`, `E-poçt: ${seller.email}`]}
              />
            </AdminCard>

            {canMove && (
              <AdminCard title="Açıq sorğuları köçür">
                <MoveRequestsForm
                  // Aktivlik dəyişəndə "müştəriləri də köçür" ilkin dəyəri yenilənsin
                  key={`${seller.id}:${seller.isActive}`}
                  fromId={seller.id}
                  openCount={total.open}
                  customerCount={seller.customerCount}
                  sellers={others}
                  sellerActive={seller.isActive}
                />
              </AdminCard>
            )}

            <AdminCard title="Hesabın vəziyyəti">
              <ActiveToggleForm
                kind="seller"
                id={seller.id}
                active={seller.isActive}
                name={seller.fullName}
              />
            </AdminCard>
          </div>
        )}
      </div>
    </div>
  );
}
