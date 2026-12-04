import { AdminCard } from "@/components/admin/AdminUI";
import { adminPageAccess } from "@/components/admin/people/guard";
import { NoAccess, PageTitle } from "@/components/admin/people/PageParts";
import { SellerForm } from "@/components/admin/people/SellerForm";
import { getSiteOrigin, listSellerCodes } from "@/server/queries/admin-people";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yeni satıcı" };

export default async function NewSellerPage() {
  const { allowed } = await adminPageAccess("seller.write");
  if (!allowed) return <NoAccess />;

  const [takenCodes, origin] = await Promise.all([listSellerCodes(), getSiteOrigin()]);

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageTitle title="Yeni satıcı" back={{ href: "/admin/sellers", label: "Satıcılar" }} />
      <AdminCard>
        <SellerForm takenCodes={takenCodes} origin={origin} />
      </AdminCard>
    </div>
  );
}
