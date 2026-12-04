"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { useWishlist } from "@/store/wishlist";
import { fetchProductsBySlugs } from "@/server/actions/storefront";
import { ProductCard } from "@/components/product/ProductCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState, ProductGridSkeleton } from "@/components/ui/Primitives";
import { t } from "@/lib/i18n";

export function WishlistView() {
  const slugs = useWishlist((s) => s.slugs);
  const clear = useWishlist((s) => s.clear);

  const [items, setItems] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slugs.length) {
      setItems([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchProductsBySlugs(slugs).then((rows) => {
      if (cancelled) return;
      setItems(rows);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slugs]);

  if (loading) return <ProductGridSkeleton count={4} />;

  if (items.length === 0) {
    return (
      <EmptyState
        title={t.wishlist.empty}
        body={t.wishlist.emptyHint}
        icon={<Heart size={28} strokeWidth={1} />}
        action={<ButtonLink href="/shop">{t.wishlist.emptyCta}</ButtonLink>}
      />
    );
  }

  return (
    <>
      <div className="mb-8 flex items-center justify-between border-b border-line pb-5">
        <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-muted">
          {t.shop.results(items.length)}
        </p>
        <Button variant="ghost" size="sm" onClick={clear} className="px-0">
          {t.wishlist.clear}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
