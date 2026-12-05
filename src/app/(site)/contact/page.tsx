import type { Metadata } from "next";
import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ContactForm } from "@/components/content/ContactForm";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.contact.title,
  description: t.contact.subtitle,
};

export default function ContactPage() {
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
