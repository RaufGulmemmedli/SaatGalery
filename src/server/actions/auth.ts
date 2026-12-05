"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, passwordVersion, setSessionCookie } from "@/lib/auth";
import {
  burnPasswordCheck,
  checkPassword,
  LOCK_HINT,
  takeIpAttempt,
  TOO_MANY_MESSAGE,
} from "@/lib/login-guard";
import { adminLoginSchema } from "@/lib/validators";
import { t } from "@/lib/i18n";
import { internalPath } from "@/components/customer/next-path";

/** `email` — səhv cəhddən sonra sahə boşalmasın deyə geri qaytarılır */
export type LoginState = { error?: string; email?: string };

/** Yalnız admin panelinin daxili ünvanlarına yönləndirməyə icazə verilir */
function safeAdminPath(raw: FormDataEntryValue | null): string {
  const path = internalPath(raw);
  if (!path || !/^\/admin(?:[/?]|$)/.test(path) || path.startsWith("/admin/login")) return "/admin";
  return path;
}

export async function adminLogin(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const rawEmail = formData.get("email");
  const typedEmail = typeof rawEmail === "string" ? rawEmail.trim() : "";

  const parsed = adminLoginSchema.safeParse({
    email: typedEmail,
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: t.admin.invalidCredentials, email: typedEmail };

  const email = parsed.data.email.toLowerCase();
  const nextPath = safeAdminPath(formData.get("next"));
  const fail = (error: string): LoginState => ({ error, email: typedEmail });

  const invalid = `${t.admin.invalidCredentials} ${LOCK_HINT}`;

  try {
    const release = await takeIpAttempt("login:admin");
    if (!release) return fail(TOO_MANY_MESSAGE);

    const user = await prisma.adminUser.findUnique({ where: { email } });

    // Hesab yoxdursa da eyni mesaj qaytarılır — mövcud e-poçtları sızdırmır.
    if (!user) {
      await burnPasswordCheck(parsed.data.password);
      return fail(invalid);
    }

    const check = await checkPassword(user, parsed.data.password, (patch) =>
      prisma.adminUser.update({ where: { id: user.id }, data: patch }),
    );
    if (check !== "ok") return fail(invalid);
    await release();
    // Deaktivlik yalnız düzgün şifrədən sonra bildirilir
    if (!user.isActive) return fail(t.admin.inactiveAccount);

    await setSessionCookie({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      pv: passwordVersion(user.passwordHash),
    });
  } catch (error) {
    console.error("[admin/login]", error);
    return fail("Hazırda daxil olmaq mümkün deyil. Bir az sonra yenidən cəhd edin.");
  }

  redirect(nextPath);
}

export async function adminLogout(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
