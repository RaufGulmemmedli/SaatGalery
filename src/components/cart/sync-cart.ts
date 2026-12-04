import { useCart } from "@/store/cart";
import { fetchFreshCartLines } from "@/server/actions/storefront";
import { t } from "@/lib/i18n";

/**
 * Səbəti serverlə uyğunlaşdırır və istifadəçiyə deyiləcək mesajı qaytarır
 * (dəyişiklik yoxdursa və ya serverlə əlaqə alınmayıbsa — null).
 * Yalnız klient komponentlərindən çağırılır.
 */
export async function syncCart(): Promise<string | null> {
  // `fetchFreshCartLines` bir çağırışda ən çox 50 slug qəbul edir
  const requested = new Set(useCart.getState().lines.slice(0, 50).map((l) => l.slug));
  if (!requested.size) return null;

  try {
    const fresh = await fetchFreshCartLines([...requested]);
    // Sorğu gedərkən əlavə olunan məhsullar "satışda yoxdur" sayılmasın
    const untouched = useCart.getState().lines.filter((l) => !requested.has(l.slug));
    const result = useCart.getState().reconcile([...fresh, ...untouched]);

    if (result.removed) return t.cart.removedUnavailable;
    if (result.stockAdjusted) return t.cart.stockAdjusted;
    if (result.priceChanged) return t.cart.priceChanged;
    return null;
  } catch {
    return null;
  }
}
