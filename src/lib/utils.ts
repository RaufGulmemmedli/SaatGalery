import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "Omega Seamaster 300" -> "omega-seamaster-300" (Azərbaycan hərfləri daxil) */
const SLUG_MAP: Record<string, string> = {
  ə: "e",
  Ə: "e",
  ı: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ü: "u",
  Ü: "u",
  ğ: "g",
  Ğ: "g",
  ş: "s",
  Ş: "s",
  ç: "c",
  Ç: "c",
};

export function slugify(input: string): string {
  return input
    .trim()
    .split("")
    .map((ch) => SLUG_MAP[ch] ?? ch)
    .join("")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + "…";
}

/** Azərbaycan mobil nömrəsi: +994XXXXXXXXX, 00994XXXXXXXXX və ya 0XXXXXXXXX */
export function normalizePhone(raw: string): string {
  // "00994…" beynəlxalq yazılışı "+994…" ilə eynidir
  const digits = raw.replace(/\D/g, "").replace(/^00(?=994)/, "");
  // "+994 050 …": ölkə kodundan sonrakı artıq 0 atılır
  if (digits.length === 13 && digits.startsWith("9940")) return "+994" + digits.slice(4);
  if (digits.startsWith("994")) return "+" + digits;
  if (digits.startsWith("0")) return "+994" + digits.slice(1);
  if (digits.length === 9) return "+994" + digits;
  return "+" + digits;
}

export function isValidAzPhone(raw: string): boolean {
  const n = normalizePhone(raw);
  return /^\+994\d{9}$/.test(n);
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

export function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}
