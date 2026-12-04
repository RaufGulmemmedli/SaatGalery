"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCart, cartCount, cartSubtotal, deliveryFeeFor } from "@/store/cart";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Primitives";
import { formatAzn } from "@/lib/money";
import { shopConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

export function CartDrawer() {
  const isOpen = useCart((s) => s.isOpen);
  const close = useCart((s) => s.close);
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  if (!mounted) return null;

  const subtotal = cartSubtotal(lines);
  const delivery = deliveryFeeFor(subtotal);
  const toFree =
    shopConfig.freeDeliveryOverQepik > 0 && subtotal > 0 && subtotal < shopConfig.freeDeliveryOverQepik
      ? shopConfig.freeDeliveryOverQepik - subtotal
      : 0;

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
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line bg-cream"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="flex items-center justify-between border-b border-line px-6 py-5">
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
                className="p-1 text-muted transition-colors hover:text-gold-deep"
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
                <ul className="flex-1 overflow-y-auto px-6 py-4">
                  {lines.map((line) => {
                    const limit = line.trackStock
                      ? Math.min(line.stock, shopConfig.maxQuantityPerLine)
                      : shopConfig.maxQuantityPerLine;
                    return (
                      <li key={line.slug} className="flex gap-4 border-b border-line py-5 last:border-0">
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

                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                          <p className="label-muted">{line.brandName}</p>
                          <Link
                            href={`/product/${line.slug}`}
                            onClick={close}
                            className="truncate font-display text-base font-light text-ink hover:text-gold-deep"
                          >
                            {line.model}
                          </Link>
                          <p className="font-sans text-sm tabular-nums text-ink">
                            {formatAzn(line.priceQepik)}
                          </p>

                          <div className="mt-2 flex items-center justify-between gap-3">
                            <div className="flex h-8 items-center border border-line">
                              <button
                                type="button"
                                onClick={() => setQuantity(line.slug, line.quantity - 1)}
                                aria-label="Sayı azalt"
                                className="flex h-full w-8 items-center justify-center text-muted hover:text-gold-deep"
                              >
                                <Minus size={12} strokeWidth={1.6} />
                              </button>
                              <span className="w-7 text-center font-sans text-xs tabular-nums">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => setQuantity(line.slug, line.quantity + 1)}
                                disabled={line.quantity >= limit}
                                aria-label="Sayı artır"
                                className="flex h-full w-8 items-center justify-center text-muted hover:text-gold-deep disabled:opacity-30"
                              >
                                <Plus size={12} strokeWidth={1.6} />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => remove(line.slug)}
                              aria-label={`${t.cart.remove}: ${line.model}`}
                              className="p-1 text-muted transition-colors hover:text-red-600"
                            >
                              <Trash2 size={15} strokeWidth={1.3} />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <footer className="border-t border-line px-6 py-5">
                  {toFree > 0 && (
                    <p className="mb-4 border border-gold/30 px-3 py-2 text-center font-sans text-[11px] tracking-wide text-gold-deep">
                      {t.cart.freeDeliveryHint(formatAzn(toFree))}
                    </p>
                  )}

                  <dl className="mb-5 flex flex-col gap-2 font-sans text-sm">
                    <div className="flex justify-between text-muted">
                      <dt>{t.cart.subtotal}</dt>
                      <dd className="tabular-nums text-ink">{formatAzn(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between text-muted">
                      <dt>{t.cart.delivery}</dt>
                      <dd className="tabular-nums text-ink">
                        {delivery === 0 ? t.cart.deliveryFree : formatAzn(delivery)}
                      </dd>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-line pt-3 text-base">
                      <dt className="uppercase tracking-[0.14em] text-ink">{t.cart.total}</dt>
                      <dd className="tabular-nums text-gold-deep">{formatAzn(subtotal + delivery)}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-col gap-2.5">
                    <ButtonLink href="/checkout" onClick={close} className="w-full">
                      {t.cart.checkout}
                    </ButtonLink>
                    <ButtonLink href="/cart" variant="outline" size="sm" onClick={close} className="w-full">
                      {t.cart.title}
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
