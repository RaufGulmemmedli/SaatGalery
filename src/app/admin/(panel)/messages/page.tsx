import Link from "next/link";
import { redirect } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { AdminCard, ConfirmSubmit, SubmitButton } from "@/components/admin/AdminUI";
import { adminPageAccess } from "@/components/admin/people/guard";
import { Empty, NoAccess, PageTitle } from "@/components/admin/people/PageParts";
import { Pagination } from "@/components/shop/Pagination";
import { buttonClass } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Primitives";
import { can } from "@/lib/rbac";
import type { RawSearchParams } from "@/lib/searchParams";
import { cn } from "@/lib/utils";
import { formatBakuDateTime } from "@/components/requests/format";
import { deleteMessage, markAllMessagesRead, setMessageRead } from "@/server/actions/admin-people";
import { listMessages } from "@/server/queries/admin-people";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mesajlar" };

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const { user, allowed } = await adminPageAccess("customer.read");
  if (!allowed) return <NoAccess />;

  const raw = await searchParams;
  const unreadOnly = raw.filter === "unread";
  const page = Math.max(1, Math.trunc(Number(raw.page)) || 1);
  const result = await listMessages(unreadOnly, page);
  // Sonuncu səhifədəki mesajlar silinəndə/oxunanda boş səhifədə qalmasın
  if (page > result.totalPages) {
    const filter = unreadOnly ? "filter=unread&" : "";
    redirect(`/admin/messages?${filter}page=${result.totalPages}`);
  }
  const canWrite = can(user.role, "customer.write");

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Mesajlar" sub={`${result.unread} oxunmamış mesaj`}>
        {canWrite && result.unread > 0 && (
          <form action={markAllMessagesRead}>
            <SubmitButton variant="outline" size="sm">
              Hamısını oxunmuş et
            </SubmitButton>
          </form>
        )}
      </PageTitle>

      <nav aria-label="Filtr" className="flex gap-2">
        <Link
          href="/admin/messages"
          aria-current={!unreadOnly ? "true" : undefined}
          className={buttonClass(!unreadOnly ? "primary" : "outline", "sm")}
        >
          Hamısı
        </Link>
        <Link
          href="/admin/messages?filter=unread"
          aria-current={unreadOnly ? "true" : undefined}
          className={buttonClass(unreadOnly ? "primary" : "outline", "sm")}
        >
          Oxunmamış
        </Link>
      </nav>

      {result.items.length === 0 ? (
        <AdminCard>
          <Empty>{unreadOnly ? "Oxunmamış mesaj yoxdur." : "Hələ mesaj yoxdur."}</Empty>
        </AdminCard>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-3">
          {result.items.map((m) => (
            <li
              key={m.id}
              className={cn(
                "min-w-0 border bg-cream p-4 sm:p-5",
                m.isRead ? "border-line" : "border-gold",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 break-words font-sans text-sm font-medium">{m.fullName}</p>
                <span className="flex items-center gap-2 font-sans text-[0.75rem] text-muted">
                  {!m.isRead && <Badge tone="gold">Yeni</Badge>}
                  {formatBakuDateTime(m.createdAt)}
                </span>
              </div>

              {(m.phone || m.email) && (
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                  {m.phone && (
                    <a
                      href={`tel:${m.phone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex items-center gap-1.5 py-1 font-sans text-xs text-gold-deep hover:underline"
                    >
                      <Phone size={12} strokeWidth={1.4} />
                      {m.phone}
                    </a>
                  )}
                  {m.email && (
                    <a
                      href={`mailto:${m.email}`}
                      className="inline-flex items-center gap-1.5 break-all py-1 font-sans text-xs text-gold-deep hover:underline"
                    >
                      <Mail size={12} strokeWidth={1.4} />
                      {m.email}
                    </a>
                  )}
                </div>
              )}

              {m.seller && (
                <p className="mt-2 font-sans text-xs text-muted">
                  Satıcı: <span className="text-ink">{m.seller.fullName}</span>
                  {m.sellerReadAt ? " · satıcı oxuyub" : " · satıcı hələ oxumayıb"}
                </p>
              )}

              {m.subject && <p className="mt-3 break-words font-sans text-sm">{m.subject}</p>}
              <p className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-charcoal">
                {m.body}
              </p>

              {canWrite && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <form action={setMessageRead}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="read" value={m.isRead ? "0" : "1"} />
                    <SubmitButton variant="outline" size="sm">
                      {m.isRead ? "Oxunmamış et" : "Oxundu"}
                    </SubmitButton>
                  </form>
                  <form action={deleteMessage}>
                    <input type="hidden" name="id" value={m.id} />
                    <ConfirmSubmit message="Bu mesaj silinsin? Əməliyyat geri qaytarılmır.">
                      Sil
                    </ConfirmSubmit>
                  </form>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        pathname="/admin/messages"
        searchParams={raw}
      />
    </div>
  );
}
