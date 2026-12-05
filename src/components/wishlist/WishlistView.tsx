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
  const prune = useWishlist((s) => s.prune);

  const [items, setItems] = useState<ProductCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = slugs.join(",");

  useEffect(() => {
    if (!key) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const requested = key.split(",").slice(0, 60);
    setFailed(false);
    fetchProductsBySlugs(requested)
      .then((rows) => {
        if (cancelled) return;
        setItems(rows);
        // Boş cavab müvəqqəti nasazlıq da ola bilər — onda heç nə silinmir.
        if (rows.length > 0 && rows.length < requested.length) {
          const found = new Set(rows.map((r) => r.slug));
          prune(requested.filter((s) => !found.has(s)));
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key, attempt, prune]);

  if (failed) {
    return (
      <EmptyState
        title={t.errors.generalTitle}
        body="İnternet bağlantınızı yoxlayıb yenidən cəhd edin."
        action={
          <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>
            {t.errors.retry}
          </Button>
        }
      />
    );
  }

  if (items === null) return <ProductGridSkeleton count={4} />;

  // Ürəyi söndürülən məhsul yeni sorğunu gözləmədən siyahıdan çıxır.
  const visible = items.filter((p) => slugs.includes(p.slug));

  if (visible.length === 0) {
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
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-line pb-5">
        <p className="font-sans text-[0.75rem] uppercase tracking-[0.18em] text-muted">
          {t.shop.results(visible.length)}
        </p>
        <Button variant="ghost" size="sm" onClick={clear} className="px-0 sm:px-0">
          {t.wishlist.clear}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
