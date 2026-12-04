"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart, cartSubtotal, deliveryFeeFor } from "@/store/cart";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/Primitives";
import { formatAzn } from "@/lib/money";
import { shopConfig } from "@/lib/config";
import { t } from "@/lib/i18n";

export function CartView() {
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="flex flex-col gap-5">
        {Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        title={t.cart.empty}
        body={t.cart.emptyHint}
        icon={<ShoppingBag size={28} strokeWidth={1} />}
        action={<ButtonLink href="/shop">{t.cart.emptyCta}</ButtonLink>}
      />
    );
  }

  const subtotal = cartSubtotal(lines);
  const delivery = deliveryFeeFor(subtotal);

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_360px] lg:gap-16">
      <ul className="border-t border-line">
        {lines.map((line) => {
          const limit = line.trackStock
            ? Math.min(line.stock, shopConfig.maxQuantityPerLine)
            : shopConfig.maxQuantityPerLine;

          return (
            <li key={line.slug} className="flex gap-5 border-b border-line py-6 sm:gap-7">
              <Link
                href={`/product/${line.slug}`}
                className="relative h-32 w-24 shrink-0 overflow-hidden bg-sand sm:h-40 sm:w-32"
              >
                <ProductImage
                  src={line.image}
                  alt={`${line.brandName} ${line.model}`}
                  dialColor={line.dialColor}
                  caseMaterial={line.caseMaterial}
                  seed={seedFromSlug(line.slug)}
                  sizes="128px"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <p className="label-muted">{line.brandName}</p>
                <Link
                  href={`/product/${line.slug}`}
                  className="link-underline mt-1 w-fit font-display text-lg font-light text-ink"
                >
                  {line.model}
                </Link>
                <p className="mt-2 font-sans text-sm tabular-nums text-muted">
                  {formatAzn(line.priceQepik)}
                </p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-4">
                  <div className="flex h-9 items-center border border-line">
                    <button
                      type="button"
                      onClick={() => setQuantity(line.slug, line.quantity - 1)}
                      aria-label="Sayı azalt"
                      className="flex h-full w-9 items-center justify-center text-muted hover:text-gold-deep"
                    >
                      <Minus size={13} strokeWidth={1.5} />
                    </button>
                    <span className="w-9 text-center font-sans text-sm tabular-nums">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity(line.slug, line.quantity + 1)}
                      disabled={line.quantity >= limit}
                      aria-label="Sayı artır"
                      className="flex h-full w-9 items-center justify-center text-muted hover:text-gold-deep disabled:opacity-30"
                    >
                      <Plus size={13} strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="flex items-center gap-5">
                    <span className="font-sans text-base tabular-nums text-ink">
                      {formatAzn(line.priceQepik * line.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(line.slug)}
                      aria-label={`${t.cart.remove}: ${line.model}`}
                      className="p-1 text-muted transition-colors hover:text-red-600"
                    >
                      <Trash2 size={16} strokeWidth={1.3} />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-line p-7">
          <h2 className="mb-6 font-sans text-[11px] uppercase tracking-[0.22em] text-gold-deep">
            {t.checkout.summarySection}
          </h2>

          <dl className="flex flex-col gap-3 font-sans text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.subtotal}</dt>
              <dd className="tabular-nums text-ink">{formatAzn(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">{t.cart.delivery}</dt>
              <dd className="tabular-nums text-ink">
                {delivery === 0 ? t.cart.deliveryFree : formatAzn(delivery)}
              </dd>
            </div>
            <div className="mt-3 flex justify-between border-t border-line pt-4 text-base">
              <dt className="uppercase tracking-[0.14em] text-ink">{t.cart.total}</dt>
              <dd className="tabular-nums text-gold-deep">{formatAzn(subtotal + delivery)}</dd>
            </div>
          </dl>

          <ButtonLink href="/checkout" className="mt-7 w-full">
            {t.cart.checkout}
          </ButtonLink>
          <ButtonLink href="/shop" variant="ghost" size="sm" className="mt-3 w-full">
            {t.cart.continueShopping}
          </ButtonLink>
        </div>
      </aside>
    </div>
  );
}
