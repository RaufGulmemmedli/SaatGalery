import { shopParamsSchema, type ShopParams } from "@/lib/validators";

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** string[] gələn query parametrlərini ilk dəyərə endirir */
export function flattenSearchParams(raw: RawSearchParams): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") out[key] = value;
    else if (Array.isArray(value)) out[key] = value[0];
  }
  return out;
}

/**
 * Kataloq filtrləri. Hər açar ayrıca yoxlanılır: bir parametr səhvdirsə
 * (əl ilə dəyişdirilmiş URL) yalnız o atılır, qalan filtrlər işləyir.
 * Boş dəyər nəzərə alınmır ("max=" bütün məhsulları gizlətməsin).
 */
export function parseShopParams(raw: RawSearchParams): ShopParams {
  const flat = flattenSearchParams(raw);
  const out: Record<string, unknown> = {};

  for (const [key, schema] of Object.entries(shopParamsSchema.shape)) {
    const value = flat[key]?.trim();
    if (!value) continue;
    const parsed = schema.safeParse(value);
    if (parsed.success) out[key] = parsed.data;
  }

  return out as ShopParams;
}

/** Nəticəni daraldan filtr/axtarış var? (sıralama və səhifə sayılmır) */
export function hasActiveFilters(raw: RawSearchParams): boolean {
  const params = parseShopParams(raw);
  return Object.keys(params).some((key) => key !== "sort" && key !== "page");
}
