import { requireSellerPage } from "@/lib/auth";
import { getSellerNewRequestCount, getSellerUnreadMessageCount } from "@/server/queries/seller";
import { SellerShell } from "@/components/seller/SellerShell";

export const dynamic = "force-dynamic";

export default async function SellerPanelLayout({ children }: { children: React.ReactNode }) {
  // Hər səhifə də ayrıca yoxlayır — layout tək müdafiə qatı deyil.
  const seller = await requireSellerPage();
  // Say nişanları köməkçidir — alınmasa panel yenə açılmalıdır
  const zero = (error: unknown) => {
    console.error("[seller/layout]", error);
    return 0;
  };
  const [newCount, unreadCount] = await Promise.all([
    getSellerNewRequestCount(seller.id).catch(zero),
    getSellerUnreadMessageCount(seller.id).catch(zero),
  ]);

  return (
    <SellerShell sellerName={seller.fullName} newCount={newCount} unreadCount={unreadCount}>
      {children}
    </SellerShell>
  );
}
