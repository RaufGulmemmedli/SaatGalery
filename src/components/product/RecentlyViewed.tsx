"use client";

import { useEffect, useState } from "react";
import type { ProductCard as ProductCardData } from "@/lib/queries";
import { useRecentlyViewed } from "@/store/wishlist";
import { fetchProductsBySlugs } from "@/server/actions/storefront";
import { ProductCard } from "./ProductCard";
import { SectionHeader } from "@/components/ui/Section";
import { t } from "@/lib/i18n";

/** Cari məhsulu "son baxdıqlarınız" siyahısına yazır */
export function TrackRecentlyViewed({ slug }: { slug: string }) {
  const push = useRecentlyViewed((s) => s.push);
  useEffect(() => {
    push(slug);
  }, [slug, push]);
  return null;
}

export function RecentlyViewed({ excludeSlug }: { excludeSlug?: string }) {
  const slugs = useRecentlyViewed((s) => s.slugs);
  const [items, setItems] = useState<ProductCardData[]>([]);
  // Mətn açar: siyahı məzmunca dəyişməyəndə sorğu təkrarlanmır.
  const key = slugs
    .filter((s) => s !== excludeSlug)
    .slice(0, 4)
    .join(",");

  useEffect(() => {
    if (!key) {
      setItems([]);
      return;
    }
    let cancelled = false;
    fetchProductsBySlugs(key.split(","))
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch(() => {
        /* köməkçi bölmədir — alınmasa göstərilmir */
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (items.length === 0) return null;

  return (
    <section className="border-t border-line py-16 sm:py-20">
      <div className="container-lux">
        <SectionHeader title={t.product.recentlyViewed} />
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:gap-x-8 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
