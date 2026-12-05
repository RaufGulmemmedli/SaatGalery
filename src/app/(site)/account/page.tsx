import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClipboardList, KeyRound } from "lucide-react";
import { CartReminder } from "@/components/customer/CartReminder";
import { LogoutButton } from "@/components/customer/LogoutButton";
import { PasswordChangeForm } from "@/components/customer/PasswordChangeForm";
import { RequestCard } from "@/components/customer/RequestCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Primitives";
import { getCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Hesabım",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const customer = await getCustomer();
  if (!customer) redirect("/login?expired=1&next=%2Faccount");

  // Yalnız bu müştərinin sorğuları; vəsiqə yolları və daxili qeydlər seçilmir.
  const requests = await prisma.creditRequest.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      requestNo: true,
      status: true,
      createdAt: true,
      phone: true,
      paymentType: true,
      termMonths: true,
      creditTotalQepik: true,
      cashTotalQepik: true,
      closeReason: true,
      items: {
        select: {
          id: true,
          brandName: true,
          modelName: true,
          imageUrl: true,
          cashPriceQepik: true,
          creditPriceQepik: true,
          quantity: true,
          product: { select: { slug: true, isActive: true } },
        },
      },
    },
  });

  return (
    <div className="container-narrow flex flex-col gap-8 pb-20 pt-28 sm:pb-28 sm:pt-36">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="min-w-0">
          <h1 className="text-4xl sm:text-5xl">Hesabım</h1>
          <p className="mt-3 break-words text-sm text-ink">{customer.fullName}</p>
          <p className="mt-1 text-sm tabular-nums text-muted">{customer.phone}</p>
        </div>
        <LogoutButton />
      </header>

      <CartReminder />

      <section aria-labelledby="requests-title">
        <h2 id="requests-title" className="mb-4 text-2xl">
          Sorğularım
        </h2>
        {requests.length === 0 ? (
          <EmptyState
            title="Hələ sorğunuz yoxdur"
            body="Saat seçib səbətə əlavə edin, nağd sifariş və ya kredit sorğusu göndərin. Statusunu burada izləyəcəksiniz."
            icon={<ClipboardList size={28} strokeWidth={1} />}
            action={<ButtonLink href="/shop">Saatlara bax</ButtonLink>}
          />
        ) : (
          <div className="flex flex-col gap-5">
            {requests.map((request) => (
              <RequestCard key={request.id} request={request} />
            ))}
          </div>
        )}
      </section>

      <details className="card-lux">
        <summary className="flex cursor-pointer items-center gap-3 p-4 text-sm text-ink sm:p-5">
          <KeyRound size={17} strokeWidth={1.4} className="text-gold-deep" />
          Şifrəni dəyiş
        </summary>
        <div className="border-t border-line p-4 sm:p-5">
          <PasswordChangeForm />
        </div>
      </details>
    </div>
  );
}
