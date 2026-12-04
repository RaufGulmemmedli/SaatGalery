import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireSellerPage } from "@/lib/auth";
import { getSellerAccount } from "@/server/queries/seller";
import { sellerLogout } from "@/server/actions/seller";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/seller/Panel";
import { ProfileForm } from "@/components/seller/ProfileForm";
import { PasswordForm } from "@/components/seller/PasswordForm";

export const metadata: Metadata = { title: "Profil" };

export default async function SellerProfilePage() {
  const session = await requireSellerPage();
  const account = await getSellerAccount(session.id);
  if (!account) notFound();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl">Profil</h1>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Şəxsi məlumatlar">
          <ProfileForm
            fullName={account.fullName}
            email={account.email}
            phone={account.phone ?? ""}
          />
        </Panel>

        <Panel title="Şifrə">
          <PasswordForm email={account.email} />
        </Panel>
      </div>

      <p className="break-words font-sans text-xs leading-relaxed text-muted">
        Link kodunuz: <span className="text-ink">{account.code}</span>. Kodu yalnız administrator
        dəyişə bilər.
      </p>

      <form action={sellerLogout}>
        <Button type="submit" variant="danger" className="w-full sm:w-auto">
          Hesabdan çıx
        </Button>
      </form>
    </div>
  );
}
