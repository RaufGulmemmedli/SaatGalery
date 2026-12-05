import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

/**
 * Cəhd sayğacı — YALNIZ server. Sayğac bazadadır ki, bütün instansiyalar eyni
 * həddi görsün. Baza cavab verməsə, yaddaşdakı ehtiyat sayğac işləyir.
 */

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, { count: number; resetAt: number }>();

export type Release = () => Promise<void>;

/**
 * Sorğu göndərənin IP-si. Vercel bu başlıqları özü yazır. IPv6-da bir istifadəçiyə
 * bütöv /64 verildiyi üçün yalnız ilk dörd qrup nəzərə alınır.
 */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0].trim();
  if (!ip) return null;
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [head, tail = ""] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0");
  return [...left, ...zeros, ...right].slice(0, 4).join(":").toLowerCase();
}

function hashKey(scope: string, subject: string): string {
  const digest = createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(subject)
    .digest("hex")
    .slice(0, 32);
  return `${scope}:${digest}`;
}

function takeFromMemory(key: string, max: number, windowMs: number): Release | null {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      if (buckets.size >= MAX_BUCKETS) buckets.clear();
    }
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  if (bucket.count >= max) return null;
  bucket.count += 1;
  const taken = bucket;
  return async () => {
    taken.count -= 1;
  };
}

/**
 * Cəhdi ƏVVƏLCƏDƏN və atomik sayır (paralel sorğular həddi keçə bilmir). Həd
 * dolubsa `null`; əks halda qaytarılan funksiya cəhdi geri qaytarır.
 */
export async function takeAttempt(
  scope: string,
  subject: string,
  max: number,
  windowMs: number,
): Promise<Release | null> {
  const key = hashKey(scope, subject);
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);

  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt}::timestamp(3))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" <= ${now}::timestamp(3)
                       THEN 1 ELSE LEAST("RateLimit"."count" + 1, 1000000) END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= ${now}::timestamp(3)
                         THEN ${resetAt}::timestamp(3) ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;

    // Köhnə sətirlər arabir təmizlənir (ayrıca cron lazım olmasın)
    if (Math.random() < 0.01) {
      const stale = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      await prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "resetAt" < ${stale}::timestamp(3)`;
    }

    if (Number(rows[0]?.count) > max) return null;
    return async () => {
      await prisma.$executeRaw`
        UPDATE "RateLimit" SET "count" = GREATEST("count" - 1, 0) WHERE "key" = ${key}`.catch(
        (error) => console.error("[rate-limit] geri qaytarılmadı", error),
      );
    };
  } catch (error) {
    console.error("[rate-limit] baza sayğacı işləmədi", error);
    return takeFromMemory(key, max, windowMs);
  }
}
