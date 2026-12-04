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
