"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LayoutDashboard, LogOut, Mail, UserRound } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { sellerLogout } from "@/server/actions/seller";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/seller", label: "İcmal", icon: LayoutDashboard },
  { href: "/seller/requests", label: "Sorğular", icon: ClipboardList },
  { href: "/seller/messages", label: "Mesajlar", icon: Mail },
  { href: "/seller/profile", label: "Profil", icon: UserRound },
] as const;

export function SellerShell({
  sellerName,
  newCount,
  unreadCount,
  children,
}: {
  sellerName: string;
  newCount: number;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/seller" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  const badgeFor = (href: string) => {
    const [count, label] =
      href === "/seller/requests"
        ? [newCount, "yeni sorğu"]
        : href === "/seller/messages"
          ? [unreadCount, "oxunmamış mesaj"]
          : [0, ""];
    if (count <= 0) return null;
    return (
      <span
        className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 font-sans text-[0.6875rem] leading-none tracking-normal text-ivory"
        aria-label={`${count} ${label}`}
      >
        {count > 99 ? "99+" : count}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-40 border-b border-line bg-cream print:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/seller" className="flex min-w-0 items-center gap-3">
            <Logo variant="mark" size={26} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-sans text-sm text-ink">{sellerName}</span>
              <span className="font-sans text-[0.625rem] uppercase tracking-[0.2em] text-gold-deep">
                Satıcı paneli
              </span>
            </span>
          </Link>

          <nav aria-label="Satıcı paneli" className="hidden sm:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "flex h-14 items-center gap-2 border-b-2 px-3 font-sans text-xs transition-colors",
                      isActive(item.href)
                        ? "border-gold text-gold-deep"
                        : "border-transparent text-muted hover:text-ink",
                    )}
                  >
                    {item.label}
                    {badgeFor(item.href)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <form action={sellerLogout} className="shrink-0">
            <button
              type="submit"
              aria-label="Çıxış"
              className="flex size-10 items-center justify-center text-muted transition-colors hover:text-red-700"
            >
              <LogOut size={18} strokeWidth={1.3} aria-hidden="true" />
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 sm:px-6 sm:pb-12 sm:pt-8">
        {children}
      </main>

      {/* telefonda alt menyu — baş barmaqla əlçatan */}
      <nav
        aria-label="Satıcı paneli"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream pb-[env(safe-area-inset-bottom)] sm:hidden print:hidden"
      >
        <ul className="grid grid-cols-4">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-1 border-t-2 font-sans text-[0.75rem]",
                    isActive(item.href)
                      ? "border-gold text-gold-deep"
                      : "border-transparent text-muted",
                  )}
                >
                  <span className="relative">
                    <Icon size={20} strokeWidth={1.4} aria-hidden="true" />
                    {badgeFor(item.href) && (
                      <span className="absolute -right-3 -top-1.5">{badgeFor(item.href)}</span>
                    )}
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
