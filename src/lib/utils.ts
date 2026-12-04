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

/** 2026-11-13 formatında */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("az-AZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("az-AZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** Azərbaycan mobil nömrəsi: +994XXXXXXXXX və ya 0XXXXXXXXX */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("994")) return "+" + digits;
  if (digits.startsWith("0")) return "+994" + digits.slice(1);
  if (digits.length === 9) return "+994" + digits;
  return "+" + digits;
}

export function isValidAzPhone(raw: string): boolean {
  const n = normalizePhone(raw);
  return /^\+994\d{9}$/.test(n);
}

/** SG-20261113-4821 */
export function generateOrderNo(): string {
  const d = new Date();
  const ymd =
    d.getFullYear().toString() +
    String(d.getMonth() + 1).padStart(2, "0") +
    String(d.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SG-${ymd}-${rand}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

export function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

/** URLSearchParams-ı mutasiya etmədən yeni query string qaytarır */
export function buildQuery(
  current: URLSearchParams | Record<string, string | undefined>,
  patch: Record<string, string | number | undefined | null>,
): string {
  const params =
    current instanceof URLSearchParams
      ? new URLSearchParams(current.toString())
      : new URLSearchParams(
          Object.entries(current).filter((e): e is [string, string] => typeof e[1] === "string"),
        );

  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === null || value === "") params.delete(key);
    else params.set(key, String(value));
  }
  // Filtr dəyişəndə səhifəni sıfırla; patch özü `page` təyin edirsə ona toxunma.
  if (!("page" in patch)) params.delete("page");
  const s = params.toString();
  return s ? `?${s}` : "";
}
