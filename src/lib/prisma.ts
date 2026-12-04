import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);

/**
 * Baza əlçatan olmayanda səhifənin tamamilə çökməməsi üçün sarğı.
 * Oxuma (read) sorğularında istifadə olunur — yazma əməliyyatlarında İSTİFADƏ ETMƏYİN,
 * çünki yazma xətası istifadəçiyə bildirilməlidir.
 */
export async function safeRead<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!hasDatabaseUrl) return fallback;
  try {
    return await fn();
  } catch (error) {
    console.error("[db] oxuma xətası:", error);
    return fallback;
  }
}
