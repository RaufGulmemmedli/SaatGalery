import type { Metadata } from "next";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.checkout.successTitle,
  robots: { index: false, follow: false },
};

/**
 * Təsdiq səhifəsi sifariş nömrəsindən başqa heç bir məlumat yükləmir —
 * nömrə təxmin edilsə belə müştəri məlumatı sızmır.
 */
export default async function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ orderNo: string }>;
}) {
  const { orderNo } = await params;

  return (
    <Container narrow className="flex min-h-[70svh] flex-col items-center justify-center py-32 text-center">
      <span className="mb-8 flex size-16 items-center justify-center rounded-full border border-gold text-gold-deep">
        <Check size={26} strokeWidth={1.2} />
      </span>

      <h1 className="text-[clamp(1.9rem,4.4vw,3rem)]">{t.checkout.successTitle}</h1>

      <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">{t.checkout.successBody}</p>

      <div className="mt-10 border border-line px-8 py-5">
        <p className="label-muted">{t.checkout.orderNo}</p>
        <p className="mt-2 font-display text-2xl font-light tracking-[0.1em] text-gold-deep">
          {decodeURIComponent(orderNo)}
        </p>
      </div>

      <p className="mt-8 max-w-md font-sans text-xs leading-relaxed text-muted">
        {t.checkout.paymentNotice}
      </p>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <ButtonLink href="/shop">{t.checkout.backToShop}</ButtonLink>
        <ButtonLink href="/contact" variant="ghost" size="md">
          {t.nav.contact}
        </ButtonLink>
      </div>
    </Container>
  );
}
