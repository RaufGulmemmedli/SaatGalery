import Link from "next/link";
import type { ReactNode } from "react";
import { Phone } from "lucide-react";
import { StatusPill } from "@/components/admin/AdminUI";
import { Badge } from "@/components/ui/Primitives";
import { STATUS_LABELS } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { formatBakuDateTime, formatPhone } from "@/components/requests/format";
import type { RequestRow } from "@/server/queries/admin-people";
import { Empty } from "./PageParts";

/** Qısa sorğu siyahısı — telefonda da rahat oxunan sətirlər */
export function RequestList({
  items,
  canOpen,
  empty,
  showSeller = true,
  showCall = false,
}: {
  items: RequestRow[];
  canOpen: boolean;
  empty: string;
  showSeller?: boolean;
  /** Zəng xatırlatması rejimi: vaxt və zəng linki */
  showCall?: boolean;
}) {
  if (!items.length) return <Empty>{empty}</Empty>;

  return (
    <ul className="divide-y divide-line">
      {items.map((r) => {
        const body: ReactNode = (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <span className="min-w-0 break-words font-sans text-sm text-ink">
                {r.firstName} {r.lastName}
              </span>
              <StatusPill status={r.status} label={STATUS_LABELS[r.status]} />
            </div>
            <p className="mt-1 font-sans text-xs text-muted">
              <span className="tabular-nums">{r.requestNo}</span> · {formatBakuDateTime(r.createdAt)}
            </p>
            <p className="mt-0.5 font-sans text-xs text-muted">
              <span className="tabular-nums text-ink">
                {formatAzn(r.paymentType === "CASH" ? r.cashTotalQepik : r.creditTotalQepik)}
              </span>{" "}
              · {r.paymentType === "CASH" ? "Nağd" : `Kredit, ${r.termMonths} ay`}
              {showSeller && <> · {r.seller?.fullName ?? "Təyin edilməyib"}</>}
            </p>
            {r.hasActiveDelay && (
              <span className="mt-1.5 inline-block">
                <Badge tone="danger">Aktiv gecikmə var</Badge>
              </span>
            )}
          </>
        );

        return (
          <li key={r.id} className="py-3 first:pt-0 last:pb-0">
            {canOpen ? (
              <Link href={`/admin/requests/${r.id}`} className="block hover:bg-sand">
                {body}
              </Link>
            ) : (
              <div>{body}</div>
            )}
            {showCall && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-sans text-xs text-red-700">
                  {r.nextCallAt ? `Zəng vaxtı: ${formatBakuDateTime(r.nextCallAt)}` : null}
                </span>
                <a
                  href={`tel:${r.phone}`}
                  className="inline-flex items-center gap-1.5 border border-line-strong px-3 py-2 font-sans text-xs tabular-nums text-ink hover:border-gold hover:text-gold-deep"
                >
                  <Phone size={12} strokeWidth={1.4} />
                  {formatPhone(r.phone)}
                </a>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
