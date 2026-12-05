import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone } from "lucide-react";
import { AdminCard, Notice } from "@/components/admin/AdminUI";
import { ActiveToggleForm, PasswordResetForm } from "@/components/admin/people/AccountForms";
import { adminPageAccess } from "@/components/admin/people/guard";
import { ActiveBadge, NoAccess, PageTitle } from "@/components/admin/people/PageParts";
import { RequestList } from "@/components/admin/people/RequestList";
import { buttonClass } from "@/components/ui/Button";
import { can } from "@/lib/rbac";
import { formatBakuDate, formatBakuDateTime, formatPhone } from "@/components/requests/format";
import { getCustomerDetail, getSiteOrigin } from "@/server/queries/admin-people";

export const dynamic = "force-dynamic";
export const metadata = { title: "Müştəri" };

export default async function AdminCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, allowed } = await adminPageAccess("customer.read");
  if (!allowed) return <NoAccess />;

  const { id } = await params;
  const [customer, origin] = await Promise.all([getCustomerDetail(id), getSiteOrigin()]);
  if (!customer) notFound();

  const canWrite = can(user.role, "customer.write");
  const canSeeRequests = can(user.role, "request.read");
  const locked = customer.lockedUntil && customer.lockedUntil > new Date();

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title={customer.fullName}
        back={{ href: "/admin/customers", label: "Müştərilər" }}
        sub={
          <>
            Qeydiyyat: {formatBakuDate(customer.createdAt)} · Son giriş:{" "}
            {customer.lastLoginAt ? formatBakuDateTime(customer.lastLoginAt) : "—"}
          </>
        }
      >
        <ActiveBadge active={customer.isActive} />
      </PageTitle>

      {locked && (
        <Notice tone="warn">
          Çox sayda səhv cəhdə görə hesab {formatBakuDateTime(customer.lockedUntil as Date)} tarixinədək
          kilidlidir. Şifrəni yeniləsəniz kilid açılacaq.
        </Notice>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <a href={`tel:${customer.phone}`} className={buttonClass("outline", "sm", "tabular-nums")}>
          <Phone size={13} strokeWidth={1.4} />
          {formatPhone(customer.phone)}
        </a>
        <p className="font-sans text-xs text-muted">
          Satıcı (son daxil olduğu link):{" "}
          {customer.seller ? (
            can(user.role, "seller.read") ? (
              <Link
                href={`/admin/sellers/${customer.seller.id}`}
                className="text-gold-deep hover:underline"
              >
                {customer.seller.fullName}
              </Link>
            ) : (
              <span className="text-ink">{customer.seller.fullName}</span>
            )
          ) : (
            "yoxdur"
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.4fr_1fr]">
        <AdminCard
          title="Sorğuları"
          action={
            canSeeRequests &&
            customer.requests.length > 0 && (
              <Link
                href={`/admin/requests?customer=${customer.id}`}
                className="font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-gold-deep"
              >
                Sorğular səhifəsində aç
              </Link>
            )
          }
        >
          <RequestList
            items={customer.requests}
            canOpen={canSeeRequests}
            empty="Bu müştərinin hələ sorğusu yoxdur."
          />
        </AdminCard>

        {canWrite && (
          <div className="flex min-w-0 flex-col gap-6">
            <AdminCard title="Şifrəni yenilə">
              <p className="mb-4 font-sans text-xs leading-relaxed text-muted">
                Yeni şifrəni verməzdən əvvəl zəng edənin həqiqətən bu nömrənin sahibi olduğunu
                yoxlayın.
              </p>
              <PasswordResetForm
                key={customer.id}
                kind="customer"
                id={customer.id}
                loginLines={[`Giriş: ${origin}/login`, `Telefon: ${formatPhone(customer.phone)}`]}
              />
            </AdminCard>

            <AdminCard title="Hesabın vəziyyəti">
              <ActiveToggleForm
                kind="customer"
                id={customer.id}
                active={customer.isActive}
                name={customer.fullName}
              />
            </AdminCard>
          </div>
        )}
      </div>
    </div>
  );
}
