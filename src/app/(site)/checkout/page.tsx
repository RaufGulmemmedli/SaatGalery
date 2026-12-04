import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.checkout.title,
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <>
      <PageHeader title={t.checkout.title} />
      <Container className="py-12 sm:py-16">
        <CheckoutForm />
      </Container>
    </>
  );
}
