"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/brand/Logo";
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
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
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
      "link-underline font-sans text-[11px] uppercase tracking-[0.2em] transition-colors",
      pathname.startsWith(href) ? "text-gold-deep" : "text-ink hover:text-gold-deep",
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
            {/* sol: mobil menyu + desktop naviqasiya */}
            <div className="flex flex-1 items-center gap-8">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="p-1 text-ink transition-colors hover:text-gold-deep lg:hidden"
                aria-label={t.nav.openMenu}
                aria-expanded={menuOpen}
              >
                <Menu size={20} strokeWidth={1.3} />
              </button>

              <nav className="hidden lg:block" aria-label="Əsas menyu">
                <ul className="flex items-center gap-8">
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
              <Logo size={22} className="sm:hidden" />
              <Logo
                size={scrolled ? 25 : 30}
                withTagline={!scrolled}
                className="hidden sm:inline-flex"
              />
            </Link>

            {/* sağ: axtarış, seçilmişlər, səbət */}
            <div className="flex flex-1 items-center justify-end gap-5 sm:gap-6">
              <nav className="hidden lg:block" aria-label="Əlavə menyu">
                <ul className="flex items-center gap-8">
                  {NAV.slice(3).map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className={navLinkClass(item.href)}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="p-1 text-ink transition-colors hover:text-gold-deep"
                aria-label={t.nav.search}
                aria-expanded={searchOpen}
              >
                <Search size={18} strokeWidth={1.3} />
              </button>

              <Link
                href="/wishlist"
                className="relative hidden p-1 text-ink transition-colors hover:text-gold-deep sm:block"
                aria-label={t.nav.wishlist}
              >
                <Heart size={18} strokeWidth={1.3} />
                {wishCount > 0 && <CountDot value={wishCount} />}
              </Link>

              <button
                type="button"
                onClick={openCart}
                className="relative p-1 text-ink transition-colors hover:text-gold-deep"
                aria-label={`${t.nav.cart} (${count})`}
              >
                <ShoppingBag size={18} strokeWidth={1.3} />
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
              <form onSubmit={submitSearch} className="container-lux flex items-center gap-4 py-5">
                <Search size={18} strokeWidth={1.3} className="shrink-0 text-gold-deep" />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.nav.searchPlaceholder}
                  aria-label={t.nav.search}
                  className="w-full bg-transparent font-display text-lg font-light text-ink placeholder:text-muted focus:outline-none sm:text-2xl"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label={t.common.close}
                  className="shrink-0 p-1 text-muted transition-colors hover:text-ink"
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
            className="fixed inset-0 z-[95] bg-ivory lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="container-lux flex h-20 items-center justify-between">
              <Logo size={22} />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-1 text-ink transition-colors hover:text-gold-deep"
                aria-label={t.nav.closeMenu}
              >
                <X size={22} strokeWidth={1.3} />
              </button>
            </div>

            <nav className="container-lux mt-8" aria-label="Mobil menyu">
              <ul className="flex flex-col">
                {NAV.map((item, i) => (
                  <motion.li
                    key={item.href}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06 * i + 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className="border-b border-line"
                  >
                    <Link
                      href={item.href}
                      className="block py-5 font-display text-3xl font-light text-ink"
                    >
                      {item.label}
                    </Link>
                  </motion.li>
                ))}
                <motion.li
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="border-b border-line"
                >
                  <Link
                    href="/wishlist"
                    className="flex items-center justify-between py-5 font-display text-3xl font-light text-ink"
                  >
                    {t.nav.wishlist}
                    {wishCount > 0 && (
                      <span className="font-sans text-sm text-gold-deep">{wishCount}</span>
                    )}
                  </Link>
                </motion.li>
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function CountDot({ value }: { value: number }) {
  return (
    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-deep px-1 font-sans text-[9px] font-medium tabular-nums text-ivory">
      {value > 99 ? "99+" : value}
    </span>
  );
}
