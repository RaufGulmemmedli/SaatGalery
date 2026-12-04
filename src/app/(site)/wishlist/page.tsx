import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist/WishlistView";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.wishlist.title,
  description: t.wishlist.subtitle,
  robots: { index: false, follow: true },
};

export default function WishlistPage() {
  return (
    <>
      <PageHeader title={t.wishlist.title} sub={t.wishlist.subtitle} />
      <Container className="py-12 sm:py-16">
        <WishlistView />
      </Container>
    </>
  );
}
