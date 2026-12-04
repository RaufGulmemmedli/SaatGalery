"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { adminLoginSchema } from "@/lib/validators";
import { t } from "@/lib/i18n";

export type LoginState = { error?: string };

export async function adminLogin(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) return { error: t.admin.invalidCredentials };

  const email = parsed.data.email.toLowerCase();

  let nextPath = "/admin";
  const raw = formData.get("next");
  if (typeof raw === "string" && raw.startsWith("/admin") && !raw.startsWith("//")) {
    nextPath = raw;
  }

  try {
    const user = await prisma.adminUser.findUnique({ where: { email } });

    // Hesab yoxdursa da eyni mesaj qaytarılır — mövcud e-poçtları sızdırmır.
    if (!user) return { error: t.admin.invalidCredentials };
    if (!user.isActive) return { error: t.admin.inactiveAccount };

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) return { error: t.admin.invalidCredentials };

    await prisma.adminUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await setSessionCookie({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
  } catch (error) {
    console.error("[admin/login]", error);
    return { error: t.errors.dbUnavailable };
  }

  redirect(nextPath);
}

export async function adminLogout(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
