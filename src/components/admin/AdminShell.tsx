"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BadgePercent,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  ScrollText,
  ShoppingCart,
  Tag,
  Users,
  UsersRound,
  X,
  Layers,
  ExternalLink,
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
  { href: "/admin", label: t.admin.nav.dashboard, icon: LayoutDashboard, permission: "dashboard.read", exact: true },
  { href: "/admin/orders", label: t.admin.nav.orders, icon: ShoppingCart, permission: "order.read" },
  { href: "/admin/products", label: t.admin.nav.products, icon: Package, permission: "product.read" },
  { href: "/admin/brands", label: t.admin.nav.brands, icon: Tag, permission: "content.read" },
  { href: "/admin/categories", label: t.admin.nav.categories, icon: Layers, permission: "content.read" },
  { href: "/admin/collections", label: t.admin.nav.collections, icon: Images, permission: "content.read" },
  { href: "/admin/customers", label: t.admin.nav.customers, icon: UsersRound, permission: "customer.read" },
  { href: "/admin/discounts", label: t.admin.nav.discounts, icon: BadgePercent, permission: "discount.read" },
  { href: "/admin/banners", label: t.admin.nav.banners, icon: Images, permission: "content.read" },
  { href: "/admin/reviews", label: t.admin.nav.reviews, icon: MessageSquareQuote, permission: "review.read" },
  { href: "/admin/pages", label: t.admin.nav.pages, icon: ScrollText, permission: "content.read" },
  { href: "/admin/users", label: t.admin.nav.users, icon: Users, permission: "user.read" },
];

export function AdminShell({
  user,
  children,
}: {
  user: { fullName: string; email: string; role: AdminRole };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((item) => can(user.role, item.permission));

  const nav = (
    <nav aria-label={t.admin.title}>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 font-sans text-[12px] tracking-wide transition-colors duration-300",
                  active
                    ? "border-l-2 border-gold bg-sand text-gold-deep"
                    : "border-l-2 border-transparent text-muted hover:bg-sand hover:text-ink",
                )}
              >
                <Icon size={15} strokeWidth={1.4} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className="min-h-screen bg-ivory">
      {/* yan panel — desktop */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-cream lg:flex">
        <div className="border-b border-line px-5 py-6">
          <Link href="/admin" className="text-ink">
            <Logo size={22} />
          </Link>
          <p className="mt-2 font-sans text-[9px] uppercase tracking-[0.22em] text-gold-deep">
            {t.admin.title}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto py-4">{nav}</div>

        <div className="border-t border-line p-4">
          <p className="font-sans text-xs text-ink">{user.fullName}</p>
          <p className="mt-0.5 font-sans text-[10px] text-muted">{t.adminRole[user.role]}</p>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-gold-deep"
            >
              <ExternalLink size={12} strokeWidth={1.4} />
              {t.admin.nav.storefront}
            </Link>
            <form action={adminLogout}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 font-sans text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-red-600"
              >
                <LogOut size={12} strokeWidth={1.4} />
                {t.admin.signOut}
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* mobil başlıq */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-cream px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.nav.openMenu}
          className="p-1 text-ink"
        >
          <Menu size={20} strokeWidth={1.3} />
        </button>
        <Logo size={20} />
        <form action={adminLogout}>
          <button type="submit" aria-label={t.admin.signOut} className="p-1 text-muted">
            <LogOut size={18} strokeWidth={1.3} />
          </button>
        </form>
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
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-line bg-cream">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Logo size={20} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.nav.closeMenu}
                className="p-1 text-ink"
              >
                <X size={18} strokeWidth={1.3} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">{nav}</div>
          </div>
        </div>
      )}

      <div className="lg:pl-60">
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
