/**
 * Ehtiyat qaydaları — klient komponentləri də istifadə edir, ona görə
 * burada Prisma və ya server kodu import edilmir.
 */
import { shopConfig } from "@/lib/config";

type StockInfo = { stock: number; trackStock: boolean };

export function isInStock(p: StockInfo): boolean {
  return !p.trackStock || p.stock > 0;
}

/** Səbətdə bir sətir üçün icazə verilən ən böyük say */
export function maxOrderQuantity(p: StockInfo): number {
  if (!p.trackStock) return shopConfig.maxQuantityPerLine;
  return Math.max(0, Math.min(p.stock, shopConfig.maxQuantityPerLine));
}
