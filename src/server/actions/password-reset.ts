"use server";

import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { CAPTCHA_FAILED_MESSAGE, CAPTCHA_FIELD, verifyCaptcha } from "@/lib/captcha";
import { takeIpAttempt, TOO_MANY_MESSAGE } from "@/lib/login-guard";
import { hashPassword } from "@/lib/password";
import {
  hashResetToken,
  newResetToken,
  resetAvailable,
  resetOrigin,
  RESET_TOKEN_PATTERN,
  RESET_TTL_MS,
  sendResetEmail,
} from "@/lib/password-reset";
import { takeAttempt } from "@/lib/rate-limit";
import { fieldErrors, passwordResetSchema, type FieldErrors } from "@/lib/validators";
import { t } from "@/lib/i18n";

export type ForgotState = { done?: boolean; error?: string; email?: string };
export type ResetState = {
  done?: boolean;
  error?: string;
  fieldErrors?: FieldErrors;
  loginPath?: string;
};

const HOUR = 60 * 60 * 1000;
const INVALID_LINK = "Link etibarsızdır və ya vaxtı bitib. Yeni link sifariş edin.";
const UNAVAILABLE = "Şifrənin bərpası hazırda işləmir. Administratorla əlaqə saxlayın.";

type Role = "ADMIN" | "SELLER";

function parseRole(raw: FormDataEntryValue | null): Role | null {
  if (raw === "admin") return "ADMIN";
  if (raw === "seller") return "SELLER";
  return null;
}

/**
 * Hesab olub-olmamasından asılı olmayaraq eyni cavab qaytarılır. Axtarış və məktub
 * cavabdan SONRA (`after`) icra olunur ki, cavab müddəti də mövcud e-poçtu bildirməsin.
 */
export async function requestPasswordReset(
  _prev: ForgotState,
  formData: FormData,
): Promise<ForgotState> {
  const role = parseRole(formData.get("role"));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!role) return { error: t.errors.generalBody };
  if (!resetAvailable()) return { error: UNAVAILABLE, email };
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: t.errors.invalidEmail, email };
  }

  try {
    if (!(await takeIpAttempt("reset"))) return { error: TOO_MANY_MESSAGE, email };
    if (!(await verifyCaptcha(formData.get(CAPTCHA_FIELD)))) {
      return { error: CAPTCHA_FAILED_MESSAGE, email };
    }

    // Eyni ünvana məktub yağdırmaq və Gmail gündəlik limitini bitirmək olmasın.
    // Hədd dolubsa cavab yenə eynidir, sadəcə məktub getmir.
    const perEmail = await takeAttempt("reset:email", `${role}:${email}`, 3, HOUR);
    const global = await takeAttempt("reset:day", "all", 100, 24 * HOUR);
    if (!perEmail || !global) return { done: true };

    after(async () => {
      try {
        const account =
          role === "ADMIN"
            ? await prisma.adminUser.findUnique({
                where: { email },
                select: { id: true, isActive: true },
              })
            : await prisma.seller.findUnique({
                where: { email },
                select: { id: true, isActive: true },
              });
        if (!account?.isActive) return;

        const origin = resetOrigin();
        if (!origin) return;

        const token = newResetToken();
        const now = new Date();
        await prisma.$transaction([
          // Köhnə linklər ləğv olunur, vaxtı keçmişlər təmizlənir
          prisma.passwordReset.deleteMany({
            where: {
              OR: [
                { account: role, accountId: account.id },
                { expiresAt: { lt: now } },
              ],
            },
          }),
          prisma.passwordReset.create({
            data: {
              tokenHash: hashResetToken(token),
              account: role,
              accountId: account.id,
              expiresAt: new Date(now.getTime() + RESET_TTL_MS),
            },
          }),
        ]);
        await sendResetEmail(email, `${origin}/reset-password/${token}`);
      } catch (error) {
        console.error("[password-reset/send]", error);
      }
    });
  } catch (error) {
    console.error("[password-reset/request]", error);
    return { error: t.errors.generalBody, email };
  }

  return { done: true };
}

export async function resetPassword(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const token = String(formData.get("token") ?? "");
  if (!RESET_TOKEN_PATTERN.test(token)) return { error: INVALID_LINK };

  const parsed = passwordResetSchema.safeParse({
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { newPassword } = parsed.data;

  // bcrypt 72 baytdan sonrasını nəzərə almır
  if (Buffer.byteLength(newPassword) > 72) {
    return { fieldErrors: { newPassword: t.errors.tooLong(72) } };
  }

  try {
    if (!(await takeIpAttempt("reset:use"))) return { error: TOO_MANY_MESSAGE };

    const tokenHash = hashResetToken(token);
    const record = await prisma.passwordReset.findUnique({ where: { tokenHash } });
    if (!record || record.expiresAt <= new Date()) return { error: INVALID_LINK };

    const passwordHash = await hashPassword(newPassword);

    // Token atomik silinir: eyni linklə iki paralel sorğudan yalnız biri keçir
    const used = await prisma.passwordReset.deleteMany({
      where: { tokenHash, expiresAt: { gt: new Date() } },
    });
    if (used.count !== 1) return { error: INVALID_LINK };

    // Hash dəyişəndə köhnə sessiyalar avtomatik etibarsız olur (passwordVersion)
    const data = { passwordHash, failedLogins: 0, lockedUntil: null };
    if (record.account === "ADMIN") {
      await prisma.adminUser.update({ where: { id: record.accountId }, data });
    } else {
      await prisma.seller.update({ where: { id: record.accountId }, data });
    }
    await prisma.passwordReset.deleteMany({
      where: { account: record.account, accountId: record.accountId },
    });

    return { done: true, loginPath: record.account === "ADMIN" ? "/admin/login" : "/seller/login" };
  } catch (error) {
    console.error("[password-reset/use]", error);
    return { error: t.errors.generalBody };
  }
}
