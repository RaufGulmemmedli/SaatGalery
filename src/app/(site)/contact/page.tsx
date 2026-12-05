import type { Metadata } from "next";
import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm } from "@/components/content/ContactForm";
import { buttonClass } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { formatPhone } from "@/components/requests/format";
import { getVisitorSeller } from "@/server/seller-attribution";

// Səhifə ziyarətçinin satıcısından asılıdır
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.contact.title,
  description: t.contact.subtitle,
};

/** WhatsApp ünvanı üçün 994XXXXXXXXX; tanınmayan formatda boş */
function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0/, "994");
  return /^994\d{9}$/.test(digits) ? digits : "";
}

export default async function ContactPage() {
  const seller = await getVisitorSeller();
  const sellerWhatsapp = seller?.phone ? whatsappNumber(seller.phone) : "";
  const { contact } = siteConfig;
  const whatsapp = contact.whatsapp.replace(/\D/g, "");

  const rows = [
    contact.phone && {
      icon: Phone,
      label: t.contact.phoneLabel,
      value: contact.phone,
      href: `tel:${contact.phone.replace(/\s/g, "")}`,
    },
    whatsapp && {
      icon: MessageCircle,
      label: "WhatsApp",
      value: "WhatsApp ilə yazın",
      href: `https://wa.me/${whatsapp}`,
    },
    contact.email && {
      icon: Mail,
      label: t.contact.emailLabel,
      value: contact.email,
      href: `mailto:${contact.email}`,
    },
    contact.address && {
      icon: MapPin,
      label: t.contact.addressLabel,
      value: contact.address,
      href: undefined,
    },
  ].filter(Boolean) as {
    icon: typeof Phone;
    label: string;
    value: string;
    href?: string;
  }[];

  const hasAside = rows.length > 0 || Boolean(contact.instagram);

  return (
    <>
      <PageHeader title={t.contact.title} sub={t.contact.subtitle} />

      <Container className="py-10 sm:py-16">
        <div
          className={cn(
            "grid grid-cols-1 gap-12",
            hasAside ? "lg:grid-cols-[1fr_340px] lg:gap-20" : "max-w-3xl",
          )}
        >
          <div className="min-w-0">
            {seller && (
              <section className="mb-9 border border-gold bg-cream p-5" aria-label="Sizin satıcınız">
                <p className="label-muted">Sizin satıcınız</p>
                <p className="mt-1.5 break-words font-sans text-base text-ink">{seller.fullName}</p>
                <p className="mt-1 font-sans text-sm leading-relaxed text-muted">
                  Aşağıda yazdığınız mesaj birbaşa satıcınıza çatacaq.
                </p>
                {seller.phone && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a
                      href={`tel:${seller.phone.replace(/[^+\d]/g, "")}`}
                      className={buttonClass("primary", "md", "tabular-nums")}
                    >
                      <Phone size={15} strokeWidth={1.5} aria-hidden="true" />
                      {formatPhone(seller.phone)}
                    </a>
                    {sellerWhatsapp && (
                      <a
                        href={`https://wa.me/${sellerWhatsapp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass("outline", "md")}
                      >
                        <MessageCircle size={15} strokeWidth={1.5} aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                )}
              </section>
            )}
            <h2 className="mb-7 font-sans text-[0.75rem] uppercase tracking-[0.22em] text-gold-deep">
              {t.contact.formTitle}
            </h2>
            <ContactForm />
          </div>

          {hasAside && (
            <aside className="min-w-0">
              {rows.length > 0 && (
                <ul className="flex flex-col gap-px border border-line bg-line">
                  {rows.map(({ icon: Icon, label, value, href }) => (
                    <li key={label} className="bg-ivory p-5 sm:p-6">
                      <p className="label-muted mb-2 flex items-center gap-2.5">
                        <Icon size={14} strokeWidth={1.4} className="text-gold-deep" />
                        {label}
                      </p>
                      {href ? (
                        <a
                          href={href}
                          className="link-underline break-all font-sans text-sm text-ink transition-colors hover:text-gold-deep"
                        >
                          {value}
                        </a>
                      ) : (
                        <p className="font-sans text-sm text-ink">{value}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {contact.instagram && (
                <a
                  href={contact.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 font-sans text-[0.75rem] uppercase tracking-[0.2em] text-gold-deep transition-opacity hover:opacity-70"
                >
                  <Instagram size={15} strokeWidth={1.4} />
                  {t.footer.followUs}
                </a>
              )}
            </aside>
          )}
        </div>
      </Container>
    </>
  );
}
