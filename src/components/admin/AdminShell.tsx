"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ClipboardList,
  ExternalLink,
  GalleryHorizontal,
  Images,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  ScrollText,
  ShieldCheck,
  Tag,
  UserRoundCheck,
  UsersRound,
  X,
} from "lucide-react";
import type { AdminRole } from "@prisma/client";
import { Logo } from "@/components/brand/Logo";
import { adminLogout } from "@/server/actions/auth";
import { can, type Permission } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  permission: Permission;
  exact?: boolean;
};

const NAV: NavItem[] = [
  { href: "/admin", label: "İcmal", icon: LayoutDashboard, permission: "dashboard.read", exact: true },
  { href: "/admin/requests", label: "Sorğular", icon: ClipboardList, permission: "request.read" },
  { href: "/admin/sellers", label: "Satıcılar", icon: UserRoundCheck, permission: "seller.read" },
  { href: "/admin/customers", label: "Müştərilər", icon: UsersRound, permission: "customer.read" },
  { href: "/admin/messages", label: "Mesajlar", icon: Mail, permission: "customer.read" },
  { href: "/admin/products", label: "Məhsullar", icon: Package, permission: "product.read" },
  { href: "/admin/brands", label: "Brendlər", icon: Tag, permission: "content.read" },
  { href: "/admin/categories", label: "Kateqoriyalar", icon: Layers, permission: "content.read" },
  { href: "/admin/collections", label: "Kolleksiyalar", icon: Images, permission: "content.read" },
  { href: "/admin/banners", label: "Bannerlər", icon: GalleryHorizontal, permission: "content.read" },
  // Səhifə redaktoru yalnız yazma icazəsi ilə açılır
  { href: "/admin/pages", label: "Səhifələr", icon: ScrollText, permission: "content.write" },
  { href: "/admin/users", label: "İstifadəçilər", icon: ShieldCheck, permission: "user.read" },
];

/** Mobildə barmaqla rahat basılsın deyə hündür sətir */
const footerAction =
  "flex min-h-11 w-full items-center gap-2 font-sans text-[0.75rem] uppercase tracking-[0.16em] transition-colors lg:min-h-8 lg:text-[0.6875rem]";

export function AdminShell({
  user,
  badges = {},
  children,
}: {
  user: { fullName: string; email: string; role: AdminRole };
  /** Naviqasiya ünvanı → gözləyən element sayı */
  badges?: Record<string, number>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((item) => can(user.role, item.permission));

  // Səhifə dəyişəndə mobil menyu bağlanır
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const nav = (
    <nav aria-label={t.admin.title}>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;
          const badge = badges[item.href] ?? 0;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 font-sans text-[0.875rem] tracking-wide transition-colors duration-300 lg:text-[0.8125rem]",
                  active
                    ? "border-l-2 border-gold bg-sand text-gold-deep"
                    : "border-l-2 border-transparent text-muted hover:bg-sand hover:text-ink",
                )}
              >
                <Icon size={15} strokeWidth={1.4} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {badge > 0 && (
                  <span className="min-w-5 rounded-full bg-ink px-1.5 py-0.5 text-center text-[0.6875rem] leading-none tabular-nums text-ivory">
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  const footer = (
    <div className="border-t border-line p-4">
      <p className="truncate font-sans text-xs text-ink">{user.fullName}</p>
      <p className="mt-0.5 font-sans text-[0.6875rem] text-muted">{t.adminRole[user.role]}</p>
      <div className="mt-2 flex flex-col gap-1">
        <Link
          href="/admin/account"
          onClick={() => setOpen(false)}
          aria-current={pathname === "/admin/account" ? "page" : undefined}
          className={cn(
            footerAction,
            "hover:text-gold-deep",
            pathname === "/admin/account" ? "text-gold-deep" : "text-muted",
          )}
        >
          <KeyRound size={13} strokeWidth={1.4} />
          Şifrəni dəyiş
        </Link>
        <Link href="/" target="_blank" className={cn(footerAction, "text-muted hover:text-gold-deep")}>
          <ExternalLink size={13} strokeWidth={1.4} />
          {t.admin.nav.storefront}
        </Link>
        <form action={adminLogout}>
          <button type="submit" className={cn(footerAction, "text-muted hover:text-red-600")}>
            <LogOut size={13} strokeWidth={1.4} />
            {t.admin.signOut}
          </button>
        </form>
      </div>
    </div>
  );

  const hasBadges = items.some((item) => (badges[item.href] ?? 0) > 0);

  return (
    <div className="min-h-screen bg-ivory">
      {/* yan panel — desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-cream lg:flex print:hidden">
        <div className="border-b border-line px-5 py-6">
          <Link href="/admin" className="text-ink">
            <Logo size={22} />
          </Link>
          <p className="mt-2 font-sans text-[0.625rem] uppercase tracking-[0.22em] text-gold-deep">
            {t.admin.title}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto py-4">{nav}</div>

        {footer}
      </aside>

      {/* mobil başlıq */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-cream px-4 py-3 lg:hidden print:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.nav.openMenu}
          aria-expanded={open}
          className="relative -m-1 p-2 text-ink"
        >
          <Menu size={20} strokeWidth={1.3} />
          {hasBadges && <span className="absolute right-1 top-1 size-2 rounded-full bg-gold-deep" />}
        </button>
        <Link href="/admin" className="text-ink">
          <Logo size={20} />
        </Link>
        {/* loqonu mərkəzdə saxlayan boşluq */}
        <span className="w-7" aria-hidden="true" />
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/45"
            onClick={() => setOpen(false)}
            aria-label={t.common.close}
            tabIndex={-1}
          />
          <div className="absolute inset-y-0 left-0 flex w-64 max-w-[85vw] flex-col border-r border-line bg-cream">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Logo size={20} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.nav.closeMenu}
                className="-m-1 p-2 text-ink"
              >
                <X size={18} strokeWidth={1.3} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">{nav}</div>
            {footer}
          </div>
        </div>
      )}

      <div className="min-w-0 lg:pl-60 print:pl-0">
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
