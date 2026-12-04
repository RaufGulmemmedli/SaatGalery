import Link from "next/link";
import { siteConfig } from "@/lib/config";

/** Şifrə bərpası avtomatik deyil — mağaza ilə əlaqə saxlanılır. */
export function ForgotPasswordHint() {
  const { phone, whatsapp } = siteConfig.contact;
  const whatsappDigits = whatsapp.replace(/\D/g, "");
  const linkClass = "text-gold-deep underline underline-offset-2";

  return (
    <p className="text-xs leading-relaxed text-muted">
      Şifrəni unutmusunuz? Onu bərpa etmək üçün mağaza ilə{" "}
      <Link href="/contact" className={linkClass}>
        əlaqə saxlayın
      </Link>
      {phone && (
        <>
          {" "}
          və ya zəng edin:{" "}
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={linkClass}>
            {phone}
          </a>
        </>
      )}
      {whatsappDigits && (
        <>
          {" "}
          (
          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noreferrer"
            className={linkClass}
          >
            WhatsApp
          </a>
          )
        </>
      )}
      .
    </p>
  );
}
