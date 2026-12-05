import Link from "next/link";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { siteConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

const catalogLinks = [
  { href: "/shop", label: t.nav.shop },
  { href: "/collections", label: t.nav.collections },
  { href: "/brands", label: t.nav.brands },
  { href: "/wishlist", label: t.nav.wishlist },
];

const customerLinks = [
  { href: "/#nece-isleyir", label: "Necə işləyir?" },
  { href: "/cart", label: t.nav.cart },
  { href: "/account", label: "Hesabım" },
  { href: "/contact", label: t.nav.contact },
];

const legalLinks = [
  { href: "/about", label: t.nav.about },
  { href: "/privacy", label: t.footer.privacy },
  { href: "/terms", label: t.footer.terms },
];

export function Footer() {
  const year = new Date().getFullYear();
  const { contact } = siteConfig;

  return (
    <footer className="border-t border-line bg-sand">
      <div className="container-lux py-12 sm:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-12 lg:gap-8">
          {/* brend */}
          <div className="col-span-2 lg:col-span-6">
            <Logo size={28} withTagline />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">
              Saat seçin və onlayn kredit sorğusu göndərin. Əməkdaşımız sizinlə telefonla əlaqə
              saxlayacaq.
            </p>

            <ul className="mt-6 flex flex-col gap-3 font-sans text-sm text-muted">
              {contact.phone && (
                <li>
                  <a
                    href={`tel:${contact.phone.replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-3 transition-colors hover:text-gold-deep"
                  >
                    <Phone size={14} strokeWidth={1.4} className="shrink-0 text-gold-deep" />
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-3 break-all transition-colors hover:text-gold-deep"
                  >
                    <Mail size={14} strokeWidth={1.4} className="shrink-0 text-gold-deep" />
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.address && (
                <li className="flex items-center gap-3">
                  <MapPin size={14} strokeWidth={1.4} className="shrink-0 text-gold-deep" />
                  {contact.address}
                </li>
              )}
            </ul>

            {contact.instagram && (
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 font-sans text-[0.75rem] uppercase tracking-[0.2em] text-gold-deep transition-opacity hover:opacity-70"
              >
                <Instagram size={15} strokeWidth={1.4} />
                {t.footer.followUs}
              </a>
            )}
          </div>

          {/* linklər */}
          <FooterColumn title="Kataloq" links={catalogLinks} className="lg:col-span-2" />
          <FooterColumn title="Müştəri" links={customerLinks} className="lg:col-span-2" />
          <FooterColumn title="Məlumat" links={legalLinks} className="lg:col-span-2" />
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-lux flex flex-col items-center justify-between gap-3 py-6 text-center sm:flex-row">
          <p className="font-sans text-[0.75rem] tracking-wide text-muted">{t.footer.rights(year)}</p>
          <p className="font-sans text-[0.75rem] uppercase tracking-[0.2em] text-muted">
            {t.brand.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
  className,
}: {
  title: string;
  links: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <div className={className}>
      <h3 className="mb-4 font-sans text-[0.75rem] uppercase tracking-[0.22em] text-gold-deep">{title}</h3>
      <ul className="flex flex-col gap-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              prefetch={l.href === "/account" ? false : undefined}
              className="link-underline font-sans text-sm text-muted transition-colors hover:text-ink"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
