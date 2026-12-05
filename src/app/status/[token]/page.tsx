import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, Phone } from "lucide-react";
import { PlainShell } from "@/components/apply/PlainShell";
import { formatBakuDateTime, formatPhone } from "@/components/requests/format";
import { ShareActions } from "@/components/seller/ShareActions";
import {
  creditSchedule,
  PAYMENT_LABELS,
  STATUS_FLOW,
  STATUS_LABELS,
  statusHint,
  STATUSES_NEEDING_REASON,
  TRACK_TOKEN_PATTERN,
} from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { getSiteOrigin } from "@/lib/site-origin";
import { flattenSearchParams, type RawSearchParams } from "@/lib/searchParams";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sifarişin vəziyyəti",
  robots: { index: false, follow: false },
  // Gizli link başqa sayta ötürülməsin
  referrer: "no-referrer",
};

/**
 * Müştərinin status linki. Giriş yoxdur — linki bilən görür, ona görə telefon,
 * ünvan, vəsiqə, əlaqə nömrələri və daxili qeydlər buraya SEÇİLMİR.
 */
export default async function StatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { token } = await params;
  if (!TRACK_TOKEN_PATTERN.test(token)) notFound();

  const request = await prisma.creditRequest.findUnique({
    where: { trackToken: token },
    select: {
      requestNo: true,
      status: true,
      paymentType: true,
      createdAt: true,
      firstName: true,
      termMonths: true,
      creditTotalQepik: true,
      cashTotalQepik: true,
      closeReason: true,
      items: { select: { id: true, brandName: true, modelName: true, quantity: true } },
      seller: { select: { fullName: true, phone: true, isActive: true } },
    },
  });
  if (!request) notFound();

  const fresh = flattenSearchParams(await searchParams).yeni === "1";
  const link = `${await getSiteOrigin()}/status/${token}`;
  const plan = creditSchedule(request);
  const closed = STATUSES_NEEDING_REASON.includes(request.status);
  const step = STATUS_FLOW.indexOf(request.status);
  const seller = request.seller?.isActive ? request.seller : null;

  return (
    <PlainShell>
      {fresh && (
        <div className="mb-6 border border-gold bg-cream p-4 sm:p-5">
          <p className="mb-2 flex items-center gap-2 font-sans text-sm font-medium text-ink">
            <Check size={18} className="text-gold-deep" aria-hidden="true" />
            Sorğunuz göndərildi
          </p>
          <p className="mb-3 font-sans text-sm leading-relaxed text-muted">
            Bu linki yadda saxlayın — sifarişinizin vəziyyətinə istənilən vaxt buradan baxa
            bilərsiniz.
          </p>
          <ShareActions url={link} text="Sifarişimin vəziyyəti:" label="Status linki" />
        </div>
      )}

      <h1 className="text-3xl">Salam, {request.firstName}</h1>
      <p className="mt-2 font-sans text-xs text-muted">
        {request.requestNo} · {formatBakuDateTime(request.createdAt)} ·{" "}
        {PAYMENT_LABELS[request.paymentType]}
      </p>

      <section className="mt-5 border border-line bg-cream p-4 sm:p-5" aria-label="Status">
        <p className="label-muted">Status</p>
        <p
          className={cn(
            "mt-1 font-display text-3xl font-light",
            closed ? "text-red-700" : "text-gold-deep",
          )}
        >
          {STATUS_LABELS[request.status]}
        </p>
        {step >= 0 && (
          <div
            className="mt-4 flex gap-1"
            role="img"
            aria-label={`Mərhələ ${step + 1} / ${STATUS_FLOW.length}`}
          >
            {STATUS_FLOW.map((s, i) => (
              <span key={s} className={cn("h-1.5 flex-1", i <= step ? "bg-gold" : "bg-stone")} />
            ))}
          </div>
        )}
        <p className="mt-4 font-sans text-sm leading-relaxed text-charcoal">
          {statusHint(request.status, request.paymentType)}
        </p>
        {closed && request.closeReason && (
          <p className="mt-2 break-words font-sans text-sm leading-relaxed text-red-700">
            Səbəb: {request.closeReason}
          </p>
        )}
      </section>

      <section className="mt-4 border border-line bg-cream p-4 font-sans text-sm sm:p-5">
        <ul className="flex flex-col gap-1 border-b border-line pb-3">
          {request.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span className="min-w-0 break-words text-ink">
                {item.brandName} {item.modelName}
              </span>
              <span className="shrink-0 text-muted">{item.quantity} əd.</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 flex flex-col gap-2">
          {plan ? (
            <>
              <Row label="Kredit yekunu" value={formatAzn(request.creditTotalQepik)} />
              <Row label={`Aylıq ödəniş (${plan.months} ay)`} value={formatAzn(plan.monthlyQepik)} />
              {plan.lastQepik !== plan.monthlyQepik && (
                <Row label="Sonuncu ay" value={formatAzn(plan.lastQepik)} />
              )}
            </>
          ) : (
            <Row label="Nağd ödəniləcək" value={formatAzn(request.cashTotalQepik)} />
          )}
        </dl>
      </section>

      {seller && (
        <section className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-line bg-cream p-4 font-sans text-sm sm:p-5">
          <p className="text-muted">
            Satıcınız: <span className="text-ink">{seller.fullName}</span>
          </p>
          {seller.phone && (
            <a
              href={`tel:${seller.phone}`}
              className="inline-flex min-h-11 items-center gap-2 border border-line-strong px-3 tabular-nums hover:border-gold hover:text-gold-deep"
            >
              <Phone size={14} strokeWidth={1.5} aria-hidden="true" />
              {formatPhone(seller.phone)}
            </a>
          )}
        </section>
      )}
    </PlainShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums text-ink">{value}</dd>
    </div>
  );
}
