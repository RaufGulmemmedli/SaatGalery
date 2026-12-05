import { Mail, MessageCircle, Phone } from "lucide-react";
import { formatBakuDateTime } from "@/components/requests/format";
import { Pagination } from "@/components/shop/Pagination";
import { Button, buttonClass } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Primitives";
import { requireSellerPage } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/searchParams";
import { cn } from "@/lib/utils";
import { setSellerMessageRead } from "@/server/actions/seller";
import { listSellerMessages } from "@/server/queries/seller";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mesajlar" };

/** "050 123 45 67" / "+994..." → 994XXXXXXXXX; tanınmayan formatda boş */
function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "994");
  return /^994\d{9}$/.test(digits) ? digits : "";
}

export default async function SellerMessagesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const seller = await requireSellerPage();
  const raw = await searchParams;
  const page = Math.max(1, Math.trunc(Number(raw.page)) || 1);
  const result = await listSellerMessages(seller.id, page);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-3xl">Mesajlar</h1>
        <p className="mt-1 font-sans text-xs text-muted">
          Linkinizlə gələn müştərilərin “Əlaqə” səhifəsindən yazdıqları.
        </p>
      </header>

      {result.items.length === 0 ? (
        <p className="border border-line bg-cream px-4 py-14 text-center font-sans text-sm text-muted">
          Hələ mesaj yoxdur.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {result.items.map((m) => {
            const read = m.sellerReadAt !== null;
            const whatsapp = m.phone ? whatsappNumber(m.phone) : "";
            return (
              <li
                key={m.id}
                className={cn("min-w-0 border bg-cream p-4", read ? "border-line" : "border-gold")}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 break-words font-sans text-sm font-medium">{m.fullName}</p>
                  <span className="flex items-center gap-2 font-sans text-[0.75rem] text-muted">
                    {!read && <Badge tone="gold">Yeni</Badge>}
                    {formatBakuDateTime(m.createdAt)}
                  </span>
                </div>

                {m.subject && <p className="mt-3 break-words font-sans text-sm">{m.subject}</p>}
                <p className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-charcoal">
                  {m.body}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {m.phone && (
                    <a
                      href={`tel:${m.phone.replace(/[^+\d]/g, "")}`}
                      className={buttonClass("primary", "sm", "tabular-nums")}
                    >
                      <Phone size={13} strokeWidth={1.5} aria-hidden="true" />
                      {m.phone}
                    </a>
                  )}
                  {whatsapp && (
                    <a
                      href={`https://wa.me/${whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClass("outline", "sm")}
                    >
                      <MessageCircle size={13} strokeWidth={1.5} aria-hidden="true" />
                      WhatsApp
                    </a>
                  )}
                  {m.email && (
                    <a href={`mailto:${m.email}`} className={buttonClass("outline", "sm", "break-all")}>
                      <Mail size={13} strokeWidth={1.5} aria-hidden="true" />
                      {m.email}
                    </a>
                  )}
                  <form action={setSellerMessageRead} className="ml-auto">
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="read" value={read ? "0" : "1"} />
                    <Button type="submit" variant="outline" size="sm">
                      {read ? "Oxunmamış et" : "Oxundu"}
                    </Button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        pathname="/seller/messages"
        searchParams={raw}
      />
    </div>
  );
}
