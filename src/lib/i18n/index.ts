import { az } from "./az";

export type Dictionary = typeof az;
export type Locale = "az" | "en" | "ru";

export const defaultLocale: Locale = "az";

/**
 * Hazırda yalnız `az` tam hazırdır.
 * İngilis/rus əlavə etmək üçün:
 *   1. `src/lib/i18n/en.ts` faylını yaradın:  `export const en = { ... } satisfies Dictionary`
 *   2. Aşağıdaki `dictionaries` obyektinə əlavə edin.
 *   3. `app/` qovluğunu `app/[locale]/` altına köçürüb `getDictionary(params.locale)` çağırın.
 * Bütün UI mətni bu lüğətdən gəldiyi üçün komponentlərə toxunmaq lazım gəlmir.
 */
const dictionaries = {
  az,
} satisfies Partial<Record<Locale, Dictionary>>;

export const availableLocales = Object.keys(dictionaries) as Locale[];

export function getDictionary(locale: Locale = defaultLocale): Dictionary {
  return (dictionaries as Partial<Record<Locale, Dictionary>>)[locale] ?? az;
}

/** Komponentlərdə birbaşa istifadə üçün qısayol */
export const t = az;
