import { ButtonLink } from "@/components/ui/Button";

export default function SellerNotFound() {
  return (
    <div className="border border-line bg-cream px-6 py-14 text-center">
      <p className="font-display text-2xl font-light text-ink">Tapılmadı</p>
      <p className="mt-3 font-sans text-sm leading-relaxed text-muted">
        Bu səhifə mövcud deyil və ya sorğu artıq sizə aid deyil.
      </p>
      <ButtonLink href="/seller/requests" className="mt-6">
        Sorğulara qayıt
      </ButtonLink>
    </div>
  );
}
