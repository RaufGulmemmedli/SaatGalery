import Link from "next/link";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { NewsletterForm } from "@/components/home/NewsletterForm";
import { siteConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

const shopLinks = [
  { href: "/shop", label: t.nav.shop },
  { href: "/collections", label: t.nav.collections },
  { href: "/brands", label: t.nav.brands },
  { href: "/wishlist", label: t.nav.wishlist },
];

const helpLinks = [
  { href: "/contact", label: t.nav.contact },
  { href: "/shipping", label: t.footer.shipping },
  { href: "/returns", label: t.footer.returns },
  { href: "/about", label: t.nav.about },
];

const legalLinks = [
  { href: "/privacy", label: t.footer.privacy },
  { href: "/terms", label: t.footer.terms },
];

export function Footer() {
  const year = new Date().getFullYear();
  const { contact } = siteConfig;

  return (
    <footer className="border-t border-line bg-sand">
      <div className="container-lux py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* brend */}
          <div className="lg:col-span-4">
            <Logo size={30} withTagline />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-muted">
              {t.footer.aboutText}
            </p>

            <ul className="mt-8 flex flex-col gap-3 font-sans text-sm text-muted">
              {contact.phone && (
                <li>
                  <a
                    href={`tel:${contact.phone.replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-3 transition-colors hover:text-gold-deep"
                  >
                    <Phone size={14} strokeWidth={1.4} className="text-gold-deep" />
                    {contact.phone}
                  </a>
                </li>
              )}
              {contact.email && (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-3 transition-colors hover:text-gold-deep"
                  >
                    <Mail size={14} strokeWidth={1.4} className="text-gold-deep" />
                    {contact.email}
                  </a>
                </li>
              )}
              {contact.address && (
                <li className="inline-flex items-center gap-3">
                  <MapPin size={14} strokeWidth={1.4} className="text-gold-deep" />
                  {contact.address}
                </li>
              )}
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
          </div>

          {/* linklər */}
          <FooterColumn title={t.footer.shopTitle} links={shopLinks} className="lg:col-span-2" />
          <FooterColumn title={t.footer.helpTitle} links={helpLinks} className="lg:col-span-2" />
          <FooterColumn title={t.footer.legalTitle} links={legalLinks} className="lg:col-span-2" />

          {/* bülleten */}
          <div className="sm:col-span-2 lg:col-span-2">
            <h3 className="mb-5 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
              {t.sections.newsletterEyebrow}
            </h3>
            <p className="mb-4 text-xs leading-relaxed text-muted">{t.sections.newsletterSub}</p>
            <NewsletterForm compact />
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-lux flex flex-col items-center justify-between gap-3 py-6 sm:flex-row">
          <p className="font-sans text-[11px] tracking-wide text-muted">{t.footer.rights(year)}</p>
          <p className="font-sans text-[11px] tracking-[0.2em] text-muted/70 uppercase">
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
      <h3 className="mb-5 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">{title}</h3>
      <ul className="flex flex-col gap-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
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
