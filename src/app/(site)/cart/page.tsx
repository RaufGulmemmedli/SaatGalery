import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.cart.title,
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <>
      <PageHeader title={t.cart.title} />
      <Container className="py-12 sm:py-16">
        <CartView />
      </Container>
    </>
  );
}
