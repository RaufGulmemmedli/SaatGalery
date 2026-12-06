import { hashPassword, verifyPassword } from "./password";
import { clientIp, takeAttempt, type Release } from "./rate-limit";

/**
 * Bir IP-dən eyni hesaba 5 səhv cəhd 15 dəqiqəlik bağlanır. Bütün IP-lərdən
 * cəmi 25 səhv olarsa hesabın özü kilidlənir. Beləcə kənar adam 5 səhv cəhdlə
 * başqasının (məsələn, adminin) girişini bağlaya bilmir.
 */
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_PER_ACCOUNT = 25;
const LOCK_MS = 15 * 60 * 1000;

type Account = { id: string; passwordHash: string; failedLogins: number; lockedUntil: Date | null };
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

  const ip = (await clientIp()) ?? "unknown";
  const release = await takeAttempt("fail", `${account.id}:${ip}`, MAX_FAILS_PER_IP, LOCK_MS);
  if (!release) {
    await burnPasswordCheck(password);
    return "locked";
  }

  const lock = () => ({ failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) });

  const row = await save({ failedLogins: { increment: 1 } });
  if (row.lockedUntil && row.lockedUntil > new Date()) return "locked";
  if (row.failedLogins > MAX_FAILS_PER_ACCOUNT) {
    await save(lock());
    return "locked";
  }

  if (await verifyPassword(password, account.passwordHash)) {
    await save({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() });
    await release();
    return "ok";
  }

  if (row.failedLogins >= MAX_FAILS_PER_ACCOUNT) {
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

/** Mobil operatorlarda bir IP arxasında çox istifadəçi olduğu üçün hədlər genişdir. */
const HOUR = 60 * 60 * 1000;
const IP_LIMITS = {
  "login:admin": { max: 30, windowMs: 15 * 60 * 1000 },
  "login:seller": { max: 30, windowMs: 15 * 60 * 1000 },
  "login:customer": { max: 30, windowMs: 15 * 60 * 1000 },
  register: { max: 20, windowMs: HOUR },
  /** satıcının hesabsız müraciət forması */
  apply: { max: 20, windowMs: HOUR },
  "apply:day": { max: 60, windowMs: 24 * HOUR },
  contact: { max: 5, windowMs: HOUR },
  /** "şifrəni unutdum" sorğusu və yeni şifrənin göndərilməsi */
  reset: { max: 5, windowMs: HOUR },
  "reset:use": { max: 20, windowMs: HOUR },
  /** satıcı linkinin açılış statistikası */
  visit: { max: 30, windowMs: HOUR },
} as const;

export const TOO_MANY_MESSAGE = "Çox sayda cəhd edildi. Bir az sonra yenidən yoxlayın.";

/**
 * Cəhdi əvvəlcədən sayır. Həd dolubsa `null`; əks halda qaytarılan funksiya
 * uğurlu girişdə cəhdi geri qaytarır.
 */
export async function takeIpAttempt(scope: keyof typeof IP_LIMITS): Promise<Release | null> {
  const ip = await clientIp();
  // IP bilinmirsə hamını bir sayğaca yığmaq real istifadəçiləri bloklayardı
  if (!ip) return async () => {};
  const { max, windowMs } = IP_LIMITS[scope];
  return takeAttempt(scope, ip, max, windowMs);
}
