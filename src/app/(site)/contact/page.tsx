import type { Metadata } from "next";
import { Clock, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/content/ContactForm";
import { PageHeader } from "@/components/ui/Primitives";
import { Container } from "@/components/ui/Section";
import { siteConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: t.contact.title,
  description: t.contact.subtitle,
};

export default function ContactPage() {
  const { contact } = siteConfig;

  const rows = [
    contact.phone && {
      icon: Phone,
      label: t.contact.phoneLabel,
      value: contact.phone,
      href: `tel:${contact.phone.replace(/\s/g, "")}`,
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
    {
      icon: Clock,
      label: t.contact.hoursLabel,
      value: t.contact.hoursValue,
      href: undefined,
    },
  ].filter(Boolean) as {
    icon: typeof Phone;
    label: string;
    value: string;
    href?: string;
  }[];

  return (
    <>
      <PageHeader title={t.contact.title} sub={t.contact.subtitle} />

      <Container className="py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-[1fr_340px] lg:gap-20">
          <div>
            <h2 className="mb-7 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
              {t.contact.formTitle}
            </h2>
            <ContactForm />
          </div>

          <aside>
            <ul className="flex flex-col gap-px border border-line bg-line">
              {rows.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="bg-ivory p-6">
                  <p className="mb-2 flex items-center gap-2.5 label-muted">
                    <Icon size={14} strokeWidth={1.4} className="text-gold-deep" />
                    {label}
                  </p>
                  {href ? (
                    <a
                      href={href}
                      className="link-underline font-sans text-sm text-ink transition-colors hover:text-gold-deep"
                    >
                      {value}
                    </a>
                  ) : (
                    <p className="font-sans text-sm text-ink">{value}</p>
                  )}
                </li>
              ))}
            </ul>

            {contact.instagram && (
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 font-sans text-[11px] uppercase tracking-[0.2em] text-gold-deep transition-opacity hover:opacity-70"
              >
                <Instagram size={15} strokeWidth={1.4} />
                {t.footer.followUs}
              </a>
            )}
          </aside>
        </div>
      </Container>
    </>
  );
}
