import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Container } from "@/components/ui/Section";
import { getCustomer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Kredit sorğusu",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const customer = await getCustomer();
  // `expired=1` — middleware köhnəlmiş cookie-ni silir (redirect dövrü olmasın)
  if (!customer) redirect("/login?expired=1&next=%2Fcheckout");

  const [firstName = "", ...rest] = customer.fullName.trim().split(/\s+/);

  return (
    <Container narrow className="pb-16 pt-28 sm:pb-24 sm:pt-36">
      <div className="mx-auto max-w-xl">
        <h1 className="mb-2 text-[clamp(1.9rem,5vw,2.8rem)]">Kredit sorğusu</h1>
        <p className="mb-8 font-sans text-sm leading-relaxed text-muted">
          3 qısa addım. Şəxsiyyət vəsiqənizi yanınızda saxlayın.
        </p>
        <CheckoutForm
          customer={{
            id: customer.id,
            firstName,
            lastName: rest.join(" "),
            phone: customer.phone,
          }}
        />
      </div>
    </Container>
  );
}
