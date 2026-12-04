import { requireSellerPage } from "@/lib/auth";
import { getSellerNewRequestCount } from "@/server/queries/seller";
import { SellerShell } from "@/components/seller/SellerShell";

export const dynamic = "force-dynamic";

export default async function SellerPanelLayout({ children }: { children: React.ReactNode }) {
  // Hər səhifə də ayrıca yoxlayır — layout tək müdafiə qatı deyil.
  const seller = await requireSellerPage();
  // Say nişanı köməkçidir — alınmasa panel yenə açılmalıdır
  const newCount = await getSellerNewRequestCount(seller.id).catch((error) => {
    console.error("[seller/layout]", error);
    return 0;
  });

  return (
    <SellerShell sellerName={seller.fullName} newCount={newCount}>
      {children}
    </SellerShell>
  );
}
