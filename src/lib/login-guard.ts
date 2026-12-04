import { headers } from "next/headers";
import { hashPassword, verifyPassword } from "./password";

/** 5 səhv cəhddən sonra hesab 15 dəqiqə kilidlənir. */
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

type Account = { passwordHash: string; failedLogins: number; lockedUntil: Date | null };
type Counters = { failedLogins: number; lockedUntil: Date | null };
type Patch = {
  failedLogins?: number | { increment: number };
  lockedUntil?: Date | null;
  lastLoginAt?: Date;
};

export type LoginCheck = "ok" | "invalid" | "locked";

let dummyHash: Promise<string> | undefined;

/**
 * Hesab yoxdursa (və ya kilidlidirsə) də bcrypt işləsin — cavab müddəti hesabın
 * mövcudluğunu sızdırmasın.
 */
export async function burnPasswordCheck(password: string): Promise<void> {
  await verifyPassword(password, await (dummyHash ??= hashPassword("yoxdur-bele-hesab")));
}

/**
 * `save` hesabı yeniləyib YENİ sayğacları qaytarmalıdır (prisma `update`).
 * Cəhd şifrə yoxlanmazdan əvvəl bazada atomik sayılır — eyni anda göndərilən
 * çoxlu sorğu limiti keçə bilməz.
 */
export async function checkPassword(
  account: Account,
  password: string,
  save: (patch: Patch) => Promise<Counters>,
): Promise<LoginCheck> {
  if (account.lockedUntil && account.lockedUntil > new Date()) {
    await burnPasswordCheck(password);
    return "locked";
  }

  const lock = () => ({ failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) });

  const row = await save({ failedLogins: { increment: 1 } });
  if (row.lockedUntil && row.lockedUntil > new Date()) return "locked";
  if (row.failedLogins > MAX_FAILS) {
    await save(lock());
    return "locked";
  }

  if (await verifyPassword(password, account.passwordHash)) {
    await save({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() });
    return "ok";
  }

  if (row.failedLogins >= MAX_FAILS) {
    await save(lock());
    return "locked";
  }
  return "invalid";
}

/** Yalnız daxil olmuş istifadəçiyə (şifrə dəyişəndə) göstərilir */
export const LOCKED_MESSAGE = "Çox sayda səhv cəhd. 15 dəqiqə sonra yenidən yoxlayın.";

/**
 * Giriş formalarında "yanlış məlumat", "kilidli" və "hesab yoxdur" hallarının
 * hamısı eyni mətni qaytarır; bu cümlə onun sonuna əlavə olunur.
 */
export const LOCK_HINT = "5 səhv cəhddən sonra giriş 15 dəqiqəlik bağlanır.";

/* --------------------------------------------------------- IP üzrə məhdudiyyət */

/**
 * Yaddaşda saxlanılır: hər server instansiyasının öz sayğacı var və restartda
 * sıfırlanır — tam qoruma deyil, kütləvi cəhdləri yavaşladır. Mobil operatorlarda
 * bir IP arxasında çox istifadəçi olduğu üçün hədlər genişdir.
 */
const IP_LIMITS = {
  "login:admin": { max: 30, windowMs: 15 * 60 * 1000 },
  "login:seller": { max: 30, windowMs: 15 * 60 * 1000 },
  "login:customer": { max: 30, windowMs: 15 * 60 * 1000 },
  register: { max: 20, windowMs: 60 * 60 * 1000 },
} as const;

const MAX_BUCKETS = 10_000;
const buckets = new Map<string, { count: number; resetAt: number }>();

export const TOO_MANY_MESSAGE = "Çox sayda cəhd edildi. Bir az sonra yenidən yoxlayın.";

async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-real-ip")?.trim() || h.get("x-forwarded-for")?.split(",")[0].trim() || null;
}

function prune(now: number) {
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
  if (buckets.size >= MAX_BUCKETS) buckets.clear();
}

/**
 * Cəhdi əvvəlcədən sayır (paralel sorğular həddi keçə bilməsin). Həd dolubsa
 * `null`; əks halda qaytarılan funksiya uğurlu girişdə cəhdi geri qaytarır.
 */
export async function takeIpAttempt(
  scope: keyof typeof IP_LIMITS,
): Promise<(() => void) | null> {
  const ip = await clientIp();
  // IP bilinmirsə hamını bir sayğaca yığmaq real istifadəçiləri bloklayardı
  if (!ip) return () => {};

  const { max, windowMs } = IP_LIMITS[scope];
  const now = Date.now();
  const key = `${scope}:${ip}`;
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_BUCKETS) prune(now);
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  if (bucket.count >= max) return null;
  bucket.count += 1;
  const taken = bucket;
  return () => {
    taken.count -= 1;
  };
}
