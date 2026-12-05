"use client";

import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useWishlist } from "@/store/wishlist";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export function WishlistButton({
  slug,
  className,
  size = 18,
  withLabel = false,
}: {
  slug: string;
  className?: string;
  size?: number;
  withLabel?: boolean;
}) {
  const slugs = useWishlist((s) => s.slugs);
  const toggle = useWishlist((s) => s.toggle);

  // localStorage hidratasiyasından əvvəl server/klient fərqi olmasın
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const active = mounted && slugs.includes(slug);
  const label = active ? t.product.removeFromWishlist : t.product.addToWishlist;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center gap-2 transition-colors duration-300",
        active ? "text-gold-deep" : "text-muted hover:text-gold-deep",
        className,
      )}
    >
      <Heart size={size} strokeWidth={1.3} fill={active ? "currentColor" : "none"} />
      {withLabel && (
        <span className="font-sans text-[0.75rem] uppercase tracking-[0.16em]">{label}</span>
      )}
    </button>
  );
}
