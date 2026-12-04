"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { isInStock } from "@/lib/queries";
import { ProductImage, seedFromSlug } from "./ProductImage";
import { WishlistButton } from "./WishlistButton";
import { AddToCart } from "./AddToCart";
import { Badge, DemoBadge, DiscountBadge, Price } from "@/components/ui/Primitives";
import { ButtonLink } from "@/components/ui/Button";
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

  const cartItem = {
    slug: product.slug,
    model: product.model,
    brandName: product.brandName,
    priceQepik: product.priceQepik,
    image: product.image,
    dialColor: product.dialColor,
    caseMaterial: product.caseMaterial,
    stock: product.stock,
    trackStock: product.trackStock,
    isDemo: product.isDemo,
  };

  return (
    <>
      <article className={cn("group relative flex flex-col", className)}>
        <Link href={href} className="frame-product block" aria-label={`${product.brandName} ${product.model}`}>
          <div
            className={cn(
              "absolute inset-0 transition-transform duration-[1200ms] [transition-timing-function:var(--ease-lux)]",
              "group-hover:scale-[1.045]",
              product.hoverImage && "group-hover:opacity-0",
            )}
          >
            <ProductImage
              src={product.image}
              alt={`${product.brandName} ${product.model}`}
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
                alt={`${product.brandName} ${product.model} — ikinci görünüş`}
                seed={seed + 1}
              />
            </div>
          )}

          {!stocked && (
            <div className="absolute inset-0 flex items-center justify-center bg-ivory/72 backdrop-blur-[1px]">
              <span className="border border-ink px-4 py-2 font-sans text-[10px] uppercase tracking-[0.24em] text-ink">
                {t.product.outOfStock}
              </span>
            </div>
          )}
        </Link>

        {/* nişanlar */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.isDemo && <DemoBadge />}
          {product.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
          {product.isBestseller && <Badge tone="ink">{t.product.badgeBestseller}</Badge>}
          <DiscountBadge priceQepik={product.priceQepik} oldPriceQepik={product.oldPriceQepik} />
        </div>

        <WishlistButton slug={product.slug} className="absolute right-3 top-3 p-1" />

        {/* tez baxış — yalnız desktop hover */}
        <button
          type="button"
          onClick={() => setQuickView(true)}
          className="absolute bottom-[calc(20%+0.75rem)] left-1/2 hidden -translate-x-1/2 translate-y-2 items-center gap-2 border border-line-strong bg-cream/95 px-4 py-2.5 font-sans text-[10px] uppercase tracking-[0.2em] text-ink opacity-0 backdrop-blur-sm transition-all duration-500 [transition-timing-function:var(--ease-lux)] hover:border-gold hover:text-gold-deep group-hover:translate-y-0 group-hover:opacity-100 lg:inline-flex"
        >
          <Eye size={13} strokeWidth={1.4} />
          {t.product.quickView}
        </button>

        <div className="mt-5 flex flex-col gap-2">
          <Link
            href={`/brands/${product.brandSlug}`}
            className="label-muted w-fit transition-colors hover:text-gold-deep"
          >
            {product.brandName}
          </Link>
          <Link href={href} className="link-underline w-fit">
            <h3 className="font-display text-lg font-light leading-snug text-ink sm:text-xl">
              {product.model}
            </h3>
          </Link>
          <Price priceQepik={product.priceQepik} oldPriceQepik={product.oldPriceQepik} />
        </div>
      </article>

      <AnimatePresence>
        {quickView && (
          <QuickViewModal
            product={product}
            stocked={stocked}
            seed={seed}
            cartItem={cartItem}
            onClose={() => setQuickView(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function QuickViewModal({
  product,
  stocked,
  seed,
  cartItem,
  onClose,
}: {
  product: ProductCardData;
  stocked: boolean;
  seed: number;
  cartItem: Parameters<typeof AddToCart>[0]["item"];
  onClose: () => void;
}) {
  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${product.brandName} ${product.model} — ${t.product.quickView}`}
    >
      <button
        type="button"
        className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
        onClick={onClose}
        aria-label={t.common.close}
        tabIndex={-1}
      />

      <motion.div
        className="relative grid w-full max-w-4xl grid-cols-1 border border-line bg-cream sm:grid-cols-2"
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
            alt={`${product.brandName} ${product.model}`}
            dialColor={product.dialColor}
            caseMaterial={product.caseMaterial}
            seed={seed}
            sizes="(max-width: 640px) 100vw, 50vw"
          />
        </div>

        <div className="flex flex-col gap-5 p-6 sm:p-10">
          <div className="flex flex-wrap gap-1.5">
            {product.isDemo && <DemoBadge />}
            {product.isNew && <Badge tone="gold">{t.product.badgeNew}</Badge>}
            <DiscountBadge priceQepik={product.priceQepik} oldPriceQepik={product.oldPriceQepik} />
          </div>

          <div>
            <p className="label-muted">{product.brandName}</p>
            <h2 className="mt-2 font-display text-2xl font-light sm:text-3xl">{product.model}</h2>
          </div>

          <Price priceQepik={product.priceQepik} oldPriceQepik={product.oldPriceQepik} size="lg" />

          <p className="font-sans text-xs uppercase tracking-[0.16em] text-muted">
            {stocked ? t.product.inStock : t.product.outOfStock}
          </p>

          {product.isDemo && (
            <p className="border-l-2 border-amber-400/50 pl-3 font-sans text-xs leading-relaxed text-amber-800">
              {t.common.demoNotice}
            </p>
          )}

          <div className="mt-auto flex flex-col gap-3 pt-4">
            <AddToCart item={cartItem} inStock={stocked} full />
            <ButtonLink href={`/product/${product.slug}`} variant="ghost" size="sm" onClick={onClose}>
              {t.product.specifications} →
            </ButtonLink>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
