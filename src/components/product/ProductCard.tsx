"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { isInStock } from "@/lib/catalog/stock";
import { useCart } from "@/store/cart";
import { ProductImage, seedFromSlug } from "./ProductImage";
import { WishlistButton } from "./WishlistButton";
import { AddToCart } from "./AddToCart";
import { toCartItem } from "./cartItem";
import { Badge, DiscountBadge, MonthlyFrom, Price } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
import { formatAzn } from "@/lib/money";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  className?: string;
}) {
  const [quickView, setQuickView] = useState(false);
  const stocked = isInStock(product);
  const seed = seedFromSlug(product.slug);
  const href = `/product/${product.slug}`;
  const title = `${product.brandName} ${product.model}`;

  return (
    <>
      <article className={cn("group relative flex h-full min-w-0 flex-col", className)}>
        <div className="relative">
          <Link href={href} className="frame-product block" aria-label={title}>
            <div
              className={cn(
                "absolute inset-0 transition-transform duration-[1200ms] [transition-timing-function:var(--ease-lux)]",
                "group-hover:scale-[1.045]",
                product.hoverImage && "group-hover:opacity-0",
              )}
            >
              <ProductImage
                src={product.image}
                alt={product.imageAlt ?? title}
                dialColor={product.dialColor}
                caseMaterial={product.caseMaterial}
                seed={seed}
                priority={priority}
              />
            </div>

            {product.hoverImage && (
              <div className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100">
                <ProductImage
                  src={product.hoverImage}
                  alt={`${title} — ikinci görünüş`}
                  seed={seed + 1}
                />
              </div>
            )}

            {!stocked && (
              <div className="absolute inset-0 flex items-center justify-center bg-ivory/70">
                <span className="border border-ink bg-ivory px-3 py-2 text-center font-sans text-[0.6875rem] uppercase tracking-[0.18em] text-ink">
                  {t.product.outOfStock}
                </span>
              </div>
            )}
          </Link>

          {/* nişanlar */}
          <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
            {product.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
            {product.isBestseller && <Badge tone="ink">{t.product.badgeBestseller}</Badge>}
            <DiscountBadge
              priceQepik={product.priceQepik}
              oldPriceQepik={product.oldPriceQepik}
            />
            {/* endirim yalnız kredit qiymətindədirsə, o da görünsün */}
            {!product.oldPriceQepik && !!product.creditOldPriceQepik && (
              <Badge tone="ink" className="tabular-nums">
                Kreditdə −{formatAzn(product.creditOldPriceQepik - product.creditPriceQepik)}
              </Badge>
            )}
          </div>

          <WishlistButton
            slug={product.slug}
            className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-full bg-cream/85"
          />

          {/* tez baxış — yalnız desktop hover */}
          <button
            type="button"
            onClick={() => setQuickView(true)}
            className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 translate-y-2 items-center gap-2 whitespace-nowrap border border-line-strong bg-cream/95 px-4 py-2.5 font-sans text-[0.6875rem] uppercase tracking-[0.2em] text-ink opacity-0 backdrop-blur-sm transition-all duration-500 [transition-timing-function:var(--ease-lux)] hover:border-gold hover:text-gold-deep focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 lg:inline-flex"
          >
            <Eye size={13} strokeWidth={1.4} />
            {t.product.quickView}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <Link
            href={`/brands/${product.brandSlug}`}
            className="label-muted w-fit max-w-full truncate transition-colors hover:text-gold-deep"
          >
            {product.brandName}
          </Link>
          <Link href={href} className="link-underline w-fit max-w-full">
            <h3 className="break-words font-display text-lg font-light leading-snug text-ink sm:text-xl">
              {product.model}
            </h3>
          </Link>
          <Price priceQepik={product.priceQepik} oldPriceQepik={product.oldPriceQepik} />
          <MonthlyFrom creditPriceQepik={product.creditPriceQepik} />
        </div>
      </article>

      <QuickViewPortal open={quickView}>
        <QuickViewModal
          product={product}
          stocked={stocked}
          seed={seed}
          onClose={() => setQuickView(false)}
        />
      </QuickViewPortal>
    </>
  );
}

/** Modal `body`-yə çıxarılır ki, animasiyalı valideynin içində kəsilməsin */
function QuickViewPortal({ open, children }: { open: boolean; children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(<AnimatePresence>{open && children}</AnimatePresence>, document.body);
}

function QuickViewModal({
  product,
  stocked,
  seed,
  onClose,
}: {
  product: ProductCardData;
  stocked: boolean;
  seed: number;
  onClose: () => void;
}) {
  const title = `${product.brandName} ${product.model}`;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // Səbət paneli açılıbsa sürüşdürmə kilidi onun ixtiyarındadır.
      if (!useCart.getState().isOpen) document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — ${t.product.quickView}`}
    >
      <button
        type="button"
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
        onClick={onClose}
        aria-label={t.common.close}
        tabIndex={-1}
      />

      <motion.div
        className="relative grid max-h-full w-full max-w-4xl grid-cols-1 overflow-y-auto border border-line bg-cream sm:grid-cols-2"
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 p-2 text-muted transition-colors hover:text-gold-deep"
          aria-label={t.common.close}
        >
          <X size={18} strokeWidth={1.4} />
        </button>

        <div className="relative aspect-square bg-sand sm:aspect-auto sm:min-h-[420px]">
          <ProductImage
            src={product.image}
            alt={product.imageAlt ?? title}
            dialColor={product.dialColor}
            caseMaterial={product.caseMaterial}
            seed={seed}
            sizes="(max-width: 640px) 100vw, 50vw"
          />
        </div>

        <div className="flex flex-col gap-4 p-6 sm:p-10">
          <div className="flex flex-wrap gap-1.5">
            {product.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
            <DiscountBadge
              priceQepik={product.priceQepik}
              oldPriceQepik={product.oldPriceQepik}
            />
          </div>

          <div>
            <p className="label-muted">{product.brandName}</p>
            <h2 className="mt-2 font-display text-2xl font-light sm:text-3xl">{product.model}</h2>
          </div>

          <div>
            <p className="label-muted mb-1">Nağd qiymət</p>
            <Price
              priceQepik={product.priceQepik}
              oldPriceQepik={product.oldPriceQepik}
              size="lg"
            />
          </div>

          <div>
            <p className="font-sans text-sm text-ink">
              Kredit qiyməti:{" "}
              <span className="tabular-nums">{formatAzn(product.creditPriceQepik)}</span>
            </p>
            <MonthlyFrom creditPriceQepik={product.creditPriceQepik} className="mt-1" />
          </div>

          <p className="font-sans text-xs uppercase tracking-[0.16em] text-muted">
            {stocked ? t.product.inStock : t.product.outOfStock}
          </p>

          <div className="mt-auto flex flex-col gap-3 pt-4">
            <AddToCart item={toCartItem(product)} inStock={stocked} full onAdded={onClose} />
            <ButtonLink
              href={`/product/${product.slug}`}
              variant="ghost"
              size="sm"
              onClick={onClose}
            >
              Ətraflı bax →
            </ButtonLink>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
