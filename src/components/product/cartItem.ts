import type { ProductCard } from "@/lib/queries";
import type { CartItemInput } from "@/store/cart";

/** Məhsul kartından səbət sətri — yalnız səbətin saxladığı sahələr */
export function toCartItem(p: ProductCard): CartItemInput {
  return {
    slug: p.slug,
    model: p.model,
    brandName: p.brandName,
    priceQepik: p.priceQepik,
    creditPriceQepik: p.creditPriceQepik,
    image: p.image,
    dialColor: p.dialColor,
    caseMaterial: p.caseMaterial,
    stock: p.stock,
    trackStock: p.trackStock,
  };
}
