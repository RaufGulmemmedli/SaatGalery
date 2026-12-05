"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCart, cartCount } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

const NAV = [
  { href: "/shop", label: t.nav.shop },
  { href: "/collections", label: t.nav.collections },
  { href: "/brands", label: t.nav.brands },
  { href: "/about", label: t.nav.about },
  { href: "/contact", label: t.nav.contact },
];

const ACCOUNT_LABEL = "Hesabım";

const MOBILE_NAV = [
  ...NAV.slice(0, 3),
  { href: "/#nece-isleyir", label: "Necə işləyir?" },
  ...NAV.slice(3),
  { href: "/wishlist", label: t.nav.wishlist },
  { href: "/account", label: ACCOUNT_LABEL },
];

const ICON_BUTTON =
  "relative size-9 shrink-0 items-center justify-center text-ink transition-colors hover:text-gold-deep";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const lines = useCart((s) => s.lines);
  const openCart = useCart((s) => s.open);
  const wishlistSlugs = useWishlist((s) => s.slugs);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = "hidden";

    // Ekran genişlənəndə menyu CSS ilə gizlənir — sürüşdürmə kilidli qalmasın.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onChange = () => wide.matches && setMenuOpen(false);
    wide.addEventListener("change", onChange);

    return () => {
      document.body.style.overflow = "";
      wide.removeEventListener("change", onChange);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const count = mounted ? cartCount(lines) : 0;
  const wishCount = mounted ? wishlistSlugs.length : 0;

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  const navLinkClass = (href: string) =>
    cn(
      "link-underline whitespace-nowrap font-sans text-[0.75rem] uppercase tracking-[0.08em] transition-colors xl:tracking-[0.18em]",
      pathname.startsWith(href) ? "text-gold-deep" : "text-ink hover:text-gold-deep",
    );

  const searchButton = (className: string) => (
    <button
      type="button"
      onClick={() => setSearchOpen((v) => !v)}
      className={cn(ICON_BUTTON, className)}
      aria-label={t.nav.search}
      aria-expanded={searchOpen}
    >
      <Search size={19} strokeWidth={1.4} />
    </button>
  );

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        {t.nav.skipToContent}
      </a>

      <header
        className={cn(
          "fixed inset-x-0 top-0 z-[80] bg-ivory/90 backdrop-blur-md transition-all duration-500 [transition-timing-function:var(--ease-lux)]",
          scrolled || menuOpen
            ? "border-b border-line shadow-[0_1px_24px_rgba(20,19,15,0.06)]"
            : "border-b border-transparent",
        )}
      >
        <div className="container-lux">
          <div
            className={cn(
              "flex items-center justify-between transition-all duration-500",
              scrolled ? "h-16 sm:h-[68px]" : "h-20 sm:h-24",
            )}
          >
            {/* sol: mobil menyu + axtarış / desktop naviqasiya */}
            <div className="-ml-2 flex flex-1 items-center lg:ml-0">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className={cn(ICON_BUTTON, "flex lg:hidden")}
                aria-label={t.nav.openMenu}
                aria-expanded={menuOpen}
              >
                <Menu size={21} strokeWidth={1.4} />
              </button>
              {searchButton("flex lg:hidden")}

              <nav className="hidden lg:block" aria-label="Əsas menyu">
                <ul className="flex items-center gap-4 xl:gap-8">
                  {NAV.slice(0, 3).map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className={navLinkClass(item.href)}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            {/* mərkəz: loqo */}
            <Link
              href="/"
              aria-label={t.brand.name}
              className="shrink-0 text-ink transition-opacity hover:opacity-70"
            >
              <NavLogo
                className={cn(
                  "transition-all duration-500",
                  scrolled ? "h-9 sm:h-11" : "h-10 sm:h-14",
                )}
              />
            </Link>

            {/* sağ: axtarış, seçilmişlər, hesab, səbət */}
            <div className="-mr-2 flex flex-1 items-center justify-end xl:gap-1">
              <nav className="mr-1 hidden lg:block xl:mr-3" aria-label="Əlavə menyu">
                <ul className="flex items-center gap-4 xl:gap-8">
                  {NAV.slice(3).map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className={navLinkClass(item.href)}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              {searchButton("hidden lg:flex")}

              <Link
                href="/wishlist"
                className={cn(ICON_BUTTON, "hidden sm:flex")}
                aria-label={t.nav.wishlist}
              >
                <Heart size={19} strokeWidth={1.4} />
                {wishCount > 0 && <CountDot value={wishCount} />}
              </Link>

              <Link
                href="/account"
                prefetch={false}
                className={cn(ICON_BUTTON, "flex")}
                aria-label={ACCOUNT_LABEL}
                title={ACCOUNT_LABEL}
              >
                <UserRound size={19} strokeWidth={1.4} />
              </Link>

              <button
                type="button"
                onClick={openCart}
                className={cn(ICON_BUTTON, "flex")}
                aria-label={`${t.nav.cart} (${count})`}
              >
                <ShoppingBag size={19} strokeWidth={1.4} />
                {count > 0 && <CountDot value={count} />}
              </button>
            </div>
          </div>
        </div>

        {/* axtarış paneli */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-line bg-cream"
            >
              <form onSubmit={submitSearch} className="container-lux flex items-center gap-4 py-4">
                <Search size={18} strokeWidth={1.3} className="shrink-0 text-gold-deep" />
                <input
                  ref={searchRef}
                  type="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  aria-label={t.nav.search}
                  className="w-full min-w-0 bg-transparent font-display text-lg font-light text-ink placeholder:text-muted focus:outline-none sm:text-2xl"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label={t.common.close}
                  className="shrink-0 p-2 text-muted transition-colors hover:text-ink"
                >
                  <X size={18} strokeWidth={1.3} />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* mobil menyu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menyu"
            className="fixed inset-0 z-[95] overflow-y-auto overscroll-contain bg-ivory lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="container-lux flex h-20 items-center justify-between">
              <NavLogo className="h-10" />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className={cn(ICON_BUTTON, "-mr-2 flex")}
                aria-label={t.nav.closeMenu}
              >
                <X size={22} strokeWidth={1.4} />
              </button>
            </div>

            <nav className="container-lux pb-10 pt-2" aria-label="Mobil menyu">
              <ul className="flex flex-col">
                {MOBILE_NAV.map((item, i) => (
                  <motion.li
                    key={item.href}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.03 * i, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="border-b border-line"
                  >
                    {/* eyni səhifədəki lövbərdə pathname dəyişmir — menyu klikdə bağlanır */}
                    <Link
                      href={item.href}
                      prefetch={item.href === "/account" ? false : undefined}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center justify-between py-4 font-display text-2xl font-light text-ink"
                    >
                      {item.label}
                      {item.href === "/wishlist" && wishCount > 0 && (
                        <span className="font-sans text-sm text-gold-deep">{wishCount}</span>
                      )}
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Nav-ın loqosu; ölçü hündürlüklə verilir, en nisbətə görə hesablanır */
function NavLogo({ className }: { className: string }) {
  return (
    <Image
      src="/brand/saat-gallery.png"
      alt={t.brand.name}
      width={148}
      height={56}
      priority
      className={cn("w-auto", className)}
    />
  );
}

function CountDot({ value }: { value: number }) {
  return (
    <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-deep px-1 font-sans text-[0.625rem] font-medium tabular-nums text-ivory">
      {value > 99 ? "99+" : value}
    </span>
  );
}
