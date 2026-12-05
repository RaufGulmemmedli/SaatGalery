"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCart, cartCount, cartCreditTotal, cartSubtotal } from "@/store/cart";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { CartTotals, PaymentPicker, useCartPayment, useCartTerm } from "@/components/cart/CreditSummary";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Primitives";
import { monthlyPlan } from "@/lib/credit";
import { formatAzn } from "@/lib/money";
import { t } from "@/lib/i18n";

export function CartDrawer() {
  const pathname = usePathname();
  const isOpen = useCart((s) => s.isOpen);
  const close = useCart((s) => s.close);
  const lines = useCart((s) => s.lines);
  const remove = useCart((s) => s.remove);
  const term = useCartTerm();
  const cash = useCartPayment() === "CASH";

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Başqa səhifəyə keçəndə (o cümlədən brauzerin "geri" düyməsi ilə) panel bağlanır
  useEffect(() => close(), [pathname, close]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);

  if (!mounted) return null;

  const monthly = monthlyPlan(cartCreditTotal(lines), term).monthlyQepik;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[100]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <button
            type="button"
            onClick={close}
            className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
            aria-label={t.common.close}
            tabIndex={-1}
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={t.cart.drawerTitle}
            className="absolute right-0 top-0 flex h-dvh w-full max-w-md flex-col border-l border-line bg-cream"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
              <h2 className="font-display text-xl font-light">
                {t.cart.drawerTitle}
                {lines.length > 0 && (
                  <span className="ml-3 font-sans text-xs tracking-[0.18em] text-muted">
                    {t.cart.itemCount(cartCount(lines))}
                  </span>
                )}
              </h2>
              <button
                type="button"
                onClick={close}
                aria-label={t.common.close}
                className="-mr-2 p-2 text-muted transition-colors hover:text-gold-deep"
              >
                <X size={20} strokeWidth={1.3} />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  title={t.cart.empty}
                  body={t.cart.emptyHint}
                  icon={<ShoppingBag size={28} strokeWidth={1} />}
                  className="border-0"
                  action={
                    <ButtonLink href="/shop" variant="outline" size="sm" onClick={close}>
                      {t.cart.emptyCta}
                    </ButtonLink>
                  }
                />
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6">
                  <ul>
                    {lines.map((line) => (
                      <li key={line.slug} className="flex gap-4 border-b border-line py-4">
                        <Link
                          href={`/product/${line.slug}`}
                          onClick={close}
                          className="relative h-24 w-20 shrink-0 overflow-hidden bg-sand"
                        >
                          <ProductImage
                            src={line.image}
                            alt={`${line.brandName} ${line.model}`}
                            dialColor={line.dialColor}
                            caseMaterial={line.caseMaterial}
                            seed={seedFromSlug(line.slug)}
                            sizes="80px"
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <p className="label-muted">{line.brandName}</p>
                          <Link
                            href={`/product/${line.slug}`}
                            onClick={close}
                            className="truncate font-display text-base font-light text-ink hover:text-gold-deep"
                          >
                            {line.model}
                          </Link>
                          <p className="font-sans text-xs tabular-nums text-ink">
                            Nağd: {formatAzn(line.priceQepik * line.quantity)}
                          </p>
                          <p className="font-sans text-xs tabular-nums text-muted">
                            Kreditlə: {formatAzn(line.creditPriceQepik * line.quantity)}
                          </p>

                          <div className="mt-2 flex items-center justify-between gap-3">
                            <QuantityStepper line={line} />
                            <button
                              type="button"
                              onClick={() => remove(line.slug)}
                              aria-label={`${t.cart.remove}: ${line.model}`}
                              className="p-2 text-muted transition-colors hover:text-red-600"
                            >
                              <Trash2 size={16} strokeWidth={1.3} />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="py-5">
                    <PaymentPicker lines={lines} />
                    <CartTotals lines={lines} className="mt-4" />
                  </div>
                </div>

                <footer className="border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
                  <p className="mb-3 flex items-baseline justify-between gap-3 font-sans text-sm">
                    <span className="text-muted">{cash ? "Nağd" : `${term} ay, ayda`}</span>
                    <span className="font-medium tabular-nums text-gold-deep">
                      {formatAzn(cash ? cartSubtotal(lines) : monthly)}
                    </span>
                  </p>
                  <div className="flex gap-2.5">
                    <ButtonLink href="/cart" variant="outline" onClick={close} className="px-4">
                      {t.cart.title}
                    </ButtonLink>
                    <ButtonLink href="/checkout" prefetch={false} onClick={close} className="flex-1">
                      {cash ? "Sifarişə keç" : "Sorğuya keç"}
                    </ButtonLink>
                  </div>
                </footer>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
