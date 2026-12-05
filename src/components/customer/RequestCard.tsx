import Image from "next/image";
import Link from "next/link";
import { Watch } from "lucide-react";
import type { CreditRequestStatus, PaymentType } from "@prisma/client";
import { Badge } from "@/components/ui/Primitives";
import {
  creditSchedule,
  PAYMENT_LABELS,
  STATUS_LABELS,
  STATUSES_NEEDING_REASON,
} from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";

export type AccountRequest = {
  id: string;
  requestNo: string;
  status: CreditRequestStatus;
  createdAt: Date;
  phone: string;
  paymentType: PaymentType;
  termMonths: number | null;
  creditTotalQepik: number;
  cashTotalQepik: number;
  closeReason: string | null;
  items: {
    id: string;
    brandName: string;
    modelName: string;
    imageUrl: string | null;
    cashPriceQepik: number;
    creditPriceQepik: number;
    quantity: number;
    product: { slug: string; isActive: boolean } | null;
  }[];
};

/** Uğurlu gedişatın addımları (rədd/ləğv bu sıraya daxil deyil) */
const FLOW: CreditRequestStatus[] = ["NEW", "CONTACTED", "REVIEWING", "APPROVED", "COMPLETED"];

const STATUS_HINTS: Record<CreditRequestStatus, string> = {
  NEW: "Sorğunuz qəbul edildi. Sizinlə telefonla əlaqə saxlanılacaq.",
  CONTACTED: "Sizinlə əlaqə saxlanılıb.",
  REVIEWING: "Sorğunuz yoxlanılır.",
  APPROVED: "Sorğunuz təsdiqləndi. Rəsmiləşdirmə üçün sizinlə əlaqə saxlanılacaq.",
  COMPLETED: "Kredit rəsmiləşdirildi.",
  REJECTED: "Sorğunuz rədd edildi.",
  CANCELLED: "Sorğu ləğv edildi.",
};

// Server UTC-də işləyə bilər — tarix Bakı vaxtı ilə göstərilir.
const dateFormat = new Intl.DateTimeFormat("az-AZ", {
  timeZone: "Asia/Baku",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function RequestCard({ request }: { request: AccountRequest }) {
  const closed = STATUSES_NEEDING_REASON.includes(request.status);
  const step = FLOW.indexOf(request.status);
  const plan = creditSchedule(request);
  const cash = request.paymentType === "CASH";
  const hint =
    cash && request.status === "COMPLETED" ? "Sifariş rəsmiləşdirildi." : STATUS_HINTS[request.status];

  const tone = closed
    ? "danger"
    : request.status === "APPROVED" || request.status === "COMPLETED"
      ? "success"
      : "gold";

  return (
    <article className="card-lux">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4 sm:p-5">
        <div>
          <h3 className="font-sans text-sm font-medium tabular-nums">{request.requestNo}</h3>
          <p className="mt-1 text-xs text-muted">
            {dateFormat.format(request.createdAt)} · {PAYMENT_LABELS[request.paymentType]}
          </p>
        </div>
        <Badge tone={tone} className="text-[0.6875rem]">
          {STATUS_LABELS[request.status]}
        </Badge>
      </header>

      <div className="border-b border-line p-4 sm:p-5">
        {step >= 0 && (
          <div
            className="mb-3 flex gap-1"
            role="img"
            aria-label={`Mərhələ ${step + 1} / ${FLOW.length}`}
          >
            {FLOW.map((s, i) => (
              <span key={s} className={cn("h-1 flex-1", i <= step ? "bg-gold" : "bg-stone")} />
            ))}
          </div>
        )}
        <p className="text-sm leading-relaxed text-charcoal">{hint}</p>
        {closed && request.closeReason && (
          <p className="mt-2 break-words text-sm leading-relaxed text-red-700">
            Səbəb: {request.closeReason}
          </p>
        )}
        {!closed && request.status !== "COMPLETED" && (
          <p className="mt-2 text-xs text-muted">
            Əlaqə nömrəsi: <span className="tabular-nums text-ink">{request.phone}</span>
          </p>
        )}
      </div>

      <ul className="divide-y divide-line px-4 sm:px-5">
        {request.items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4">
            <div className="relative flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden bg-sand text-muted">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={`${item.brandName} ${item.modelName}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <Watch size={22} strokeWidth={1} aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[0.75rem] uppercase tracking-[0.16em] text-muted">{item.brandName}</p>
              {item.product?.isActive ? (
                <Link
                  href={`/product/${item.product.slug}`}
                  className="mt-0.5 block break-words text-sm text-ink hover:text-gold-deep"
                >
                  {item.modelName}
                </Link>
              ) : (
                <p className="mt-0.5 break-words text-sm text-ink">{item.modelName}</p>
              )}
              <p className="mt-1 text-xs tabular-nums text-muted">
                {item.quantity} əd. × {formatAzn(cash ? item.cashPriceQepik : item.creditPriceQepik)}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {plan ? (
        <dl className="grid grid-cols-2 gap-4 border-t border-line bg-sand/50 p-4 text-sm sm:grid-cols-3 sm:p-5">
          <div>
            <dt className="text-xs text-muted">Müddət</dt>
            <dd className="mt-1 tabular-nums">{plan.months} ay</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Aylıq ödəniş</dt>
            <dd className="mt-1 font-medium tabular-nums">{formatAzn(plan.monthlyQepik)}</dd>
            {plan.lastQepik !== plan.monthlyQepik && (
              <dd className="mt-0.5 text-xs tabular-nums text-muted">
                son ay: {formatAzn(plan.lastQepik)}
              </dd>
            )}
          </div>
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-xs text-muted">Kredit üzrə cəmi</dt>
            <dd className="mt-1 tabular-nums">{formatAzn(request.creditTotalQepik)}</dd>
          </div>
        </dl>
      ) : (
        <dl className="border-t border-line bg-sand/50 p-4 text-sm sm:p-5">
          <dt className="text-xs text-muted">Nağd ödəniləcək məbləğ</dt>
          <dd className="mt-1 font-medium tabular-nums">{formatAzn(request.cashTotalQepik)}</dd>
        </dl>
      )}
    </article>
  );
}
