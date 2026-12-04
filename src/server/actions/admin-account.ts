"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, getSession, passwordVersion, setSessionCookie } from "@/lib/auth";
import { checkPassword, LOCKED_MESSAGE } from "@/lib/login-guard";
import { hashPassword } from "@/lib/password";
import { fieldErrors, passwordChangeSchema, type FieldErrors } from "@/lib/validators";
import { t } from "@/lib/i18n";

/** Admin hesabının öz ayarları — rol tələb etmir, yalnız etibarlı sessiya. */

export type AdminPasswordState = { ok?: boolean; error?: string; fieldErrors?: FieldErrors };

const FAILED = "Şifrəni dəyişmək alınmadı. Bir az sonra yenidən cəhd edin.";

export async function changeAdminPassword(
  _prev: AdminPasswordState,
  formData: FormData,
): Promise<AdminPasswordState> {
  // Hesab HƏMİŞƏ sessiyadan götürülür, formadan yox
  let user;
  try {
    const session = await getSession();
    user = session ? await prisma.adminUser.findUnique({ where: { id: session.id } }) : null;
  } catch (error) {
    console.error("[admin/password]", error);
    return { error: FAILED };
  }
  if (!user) {
    await clearSessionCookie();
    redirect("/admin/login?expired=1");
  }
  const { id, email, fullName, role } = user;

  const parsed = passwordChangeSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { currentPassword, newPassword } = parsed.data;

  // bcrypt 72 baytdan sonrasını nəzərə almır
  if (Buffer.byteLength(newPassword) > 72) {
    return { fieldErrors: { newPassword: t.errors.tooLong(72) } };
  }

  let passwordHash: string;
  try {
    // Girişlə eyni kilidləmə qaydası; son giriş vaxtı dəyişmir
    const check = await checkPassword(user, currentPassword, ({ failedLogins, lockedUntil }) =>
      prisma.adminUser.update({ where: { id }, data: { failedLogins, lockedUntil } }),
    );
    if (check === "locked") return { error: LOCKED_MESSAGE };
    if (check === "invalid") {
      return { fieldErrors: { currentPassword: "Cari şifrə yanlışdır." } };
    }
    if (newPassword === currentPassword) {
      return { fieldErrors: { newPassword: "Yeni şifrə köhnəsindən fərqli olmalıdır." } };
    }

    passwordHash = await hashPassword(newPassword);
    await prisma.adminUser.update({
      where: { id },
      data: { passwordHash, failedLogins: 0, lockedUntil: null },
    });
  } catch (error) {
    console.error("[admin/password]", error);
    return { error: FAILED };
  }

  // Digər cihazlardakı sessiyalar etibarsız olur, bu cihaz daxil olmuş qalır
  await setSessionCookie({ id, email, fullName, role, pv: passwordVersion(passwordHash) });
  return { ok: true };
}
