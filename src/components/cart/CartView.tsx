"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/store/cart";
import { ProductImage, seedFromSlug } from "@/components/product/ProductImage";
import { CartTotals, PaymentPicker } from "@/components/cart/CreditSummary";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/Primitives";
import { formatAzn } from "@/lib/money";
import { t } from "@/lib/i18n";

export function CartView() {
  const lines = useCart((s) => s.lines);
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

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
      <ul className="min-w-0 border-t border-line">
        {lines.map((line) => (
          <li key={line.slug} className="flex gap-4 border-b border-line py-6 sm:gap-7">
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
                className="link-underline mt-1 w-fit max-w-full break-words font-display text-lg font-light text-ink"
              >
                {line.model}
              </Link>
              <p className="mt-2 font-sans text-sm tabular-nums text-ink">
                Nağd: {formatAzn(line.priceQepik * line.quantity)}
              </p>
              <p className="font-sans text-sm tabular-nums text-muted">
                Kreditlə: {formatAzn(line.creditPriceQepik * line.quantity)}
              </p>

              <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                <QuantityStepper line={line} />
                <button
                  type="button"
                  onClick={() => remove(line.slug)}
                  aria-label={`${t.cart.remove}: ${line.model}`}
                  className="p-2 text-muted transition-colors hover:text-red-600"
                >
                  <Trash2 size={17} strokeWidth={1.3} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-line bg-cream p-5 sm:p-7">
          <PaymentPicker lines={lines} />
          <CartTotals lines={lines} className="mt-5" />

          <ButtonLink href="/checkout" prefetch={false} size="lg" className="mt-6 w-full">
            Rəsmiləşdirməyə keç
          </ButtonLink>
          <p className="mt-3 text-center font-sans text-xs leading-relaxed text-muted">
            Rəsmiləşdirmək üçün telefon nömrənizlə daxil olmaq lazımdır. Səbətiniz yadda qalacaq.
          </p>
          <ButtonLink href="/shop" variant="ghost" size="sm" className="mt-2 w-full">
            {t.cart.continueShopping}
          </ButtonLink>
        </div>
      </aside>
    </div>
  );
}
