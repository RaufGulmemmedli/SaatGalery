import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { getCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STATUS_LABELS, creditSchedule } from "@/lib/credit";
import { formatAzn } from "@/lib/money";

export const metadata: Metadata = {
  title: "Qəbul edildi",
  robots: { index: false, follow: false },
};

/** Yalnız sorğunun sahibi görür — başqasının nömrəsi ilə 404 qaytarılır. */
export default async function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ requestNo: string }>;
}) {
  const { requestNo } = await params;

  const customer = await getCustomer();
  if (!customer) {
    const next = `/checkout/ugurlu/${encodeURIComponent(requestNo)}`;
    redirect(`/login?expired=1&next=${encodeURIComponent(next)}`);
  }

  const request = await prisma.creditRequest.findFirst({
    where: { requestNo, customerId: customer.id },
    select: {
      requestNo: true,
      status: true,
      phone: true,
      paymentType: true,
      termMonths: true,
      creditTotalQepik: true,
      cashTotalQepik: true,
      items: { select: { id: true, brandName: true, modelName: true, quantity: true } },
    },
  });
  if (!request) notFound();

  const plan = creditSchedule(request);
  const cash = request.paymentType === "CASH";

  return (
    <Container narrow className="flex min-h-[70svh] flex-col items-center pb-20 pt-32 text-center">
      <span className="mb-6 flex size-16 items-center justify-center rounded-full border border-gold text-gold-deep">
        <Check size={26} strokeWidth={1.2} />
      </span>

      <h1 className="text-[clamp(1.9rem,4.4vw,3rem)]">
        {cash ? "Sifarişiniz qəbul edildi" : "Sorğunuz qəbul edildi"}
      </h1>

      <p className="mt-4 max-w-md font-sans text-sm leading-relaxed text-muted">
        Satıcımız <span className="whitespace-nowrap text-ink">{request.phone}</span> nömrəsinə zəng
        edəcək. {cash ? "Sifarişin" : "Sorğunun"} vəziyyətini hesabınızdan izləyə bilərsiniz.
      </p>

      <div className="mt-8 w-full max-w-md border border-line bg-cream p-5 text-left font-sans text-sm">
        <div className="mb-4 border-b border-line pb-4 text-center">
          <p className="label-muted">{cash ? "Sifariş nömrəsi" : "Sorğu nömrəsi"}</p>
          <p className="mt-2 break-all font-display text-2xl font-light tracking-[0.06em] text-gold-deep">
            {request.requestNo}
          </p>
        </div>

        <ul className="mb-4 flex flex-col gap-1 border-b border-line pb-4">
          {request.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-3">
              <span className="min-w-0 break-words text-ink">
                {item.brandName} {item.modelName}
              </span>
              <span className="shrink-0 text-muted">{item.quantity} əd.</span>
            </li>
          ))}
        </ul>

        <dl className="flex flex-col gap-2">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Status</dt>
            <dd className="text-ink">{STATUS_LABELS[request.status]}</dd>
          </div>
          {plan ? (
            <>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Kredit yekunu</dt>
                <dd className="tabular-nums text-ink">{formatAzn(request.creditTotalQepik)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Aylıq ödəniş ({plan.months} ay)</dt>
                <dd className="tabular-nums text-gold-deep">{formatAzn(plan.monthlyQepik)}</dd>
              </div>
              {plan.lastQepik !== plan.monthlyQepik && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Sonuncu ay</dt>
                  <dd className="tabular-nums text-ink">{formatAzn(plan.lastQepik)}</dd>
                </div>
              )}
            </>
          ) : (
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Nağd ödəniləcək</dt>
              <dd className="tabular-nums text-gold-deep">{formatAzn(request.cashTotalQepik)}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row sm:justify-center">
        <ButtonLink href="/account">Sorğularım</ButtonLink>
        <ButtonLink href="/shop" variant="outline">
          Mağazaya qayıt
        </ButtonLink>
      </div>
    </Container>
  );
}
