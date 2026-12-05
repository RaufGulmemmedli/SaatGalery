"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  clearSellerCookie,
  getSeller,
  passwordVersion,
  setSellerCookie,
} from "@/lib/auth";
import {
  burnPasswordCheck,
  checkPassword,
  LOCK_HINT,
  LOCKED_MESSAGE,
  takeIpAttempt,
  TOO_MANY_MESSAGE,
} from "@/lib/login-guard";
import { hashPassword } from "@/lib/password";
import {
  fieldErrors,
  passwordChangeSchema,
  sellerProfileSchema,
  type FieldErrors,
} from "@/lib/validators";
import { t } from "@/lib/i18n";

export type SellerLoginState = { error?: string; email?: string };
export type SellerFormState = { ok?: boolean; error?: string; fieldErrors?: FieldErrors };

const INVALID_LOGIN = `E-poçt və ya şifrə yanlışdır. ${LOCK_HINT}`;
const WRONG_PASSWORD = "Cari şifrə yanlışdır.";
const EMAIL_TAKEN = "Bu e-poçt artıq istifadə olunur.";

/** Yalnız satıcı panelinin daxilindəki yollar qəbul olunur */
function safeSellerNext(raw: FormDataEntryValue | null): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || /^\/[/\\]/.test(raw)) return "/seller";
  const base = "http://local.invalid";
  const url = new URL(raw, base);
  const inside = url.pathname === "/seller" || url.pathname.startsWith("/seller/");
  if (url.origin !== base || !inside || url.pathname.startsWith("/seller/login")) return "/seller";
  return url.pathname + url.search;
}

export async function sellerLogin(
  _prev: SellerLoginState,
  formData: FormData,
): Promise<SellerLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "E-poçt və şifrəni yazın.", email };
  if (email.length > 254 || password.length > 200) return { error: INVALID_LOGIN };

  const next = safeSellerNext(formData.get("next"));

  try {
    const release = await takeIpAttempt("login:seller");
    if (!release) return { error: TOO_MANY_MESSAGE, email };

    const seller = await prisma.seller.findUnique({ where: { email } });
    if (!seller) {
      await burnPasswordCheck(password);
      return { error: INVALID_LOGIN, email };
    }

    const result = await checkPassword(seller, password, (patch) =>
      prisma.seller.update({ where: { id: seller.id }, data: patch }),
    );
    if (result !== "ok") return { error: INVALID_LOGIN, email };
    await release();
    // Deaktivlik yalnız düzgün şifrədən sonra bildirilir
    if (!seller.isActive) {
      return { error: "Hesabınız deaktiv edilib. Administratorla əlaqə saxlayın.", email };
    }

    await setSellerCookie({
      id: seller.id,
      email: seller.email,
      fullName: seller.fullName,
      pv: passwordVersion(seller.passwordHash),
    });
  } catch (error) {
    console.error("[seller/login]", error);
    return { error: t.errors.generalBody, email };
  }

  redirect(next);
}

export async function sellerLogout(): Promise<void> {
  await clearSellerCookie();
  redirect("/seller/login");
}

/** Sessiya yoxdursa köhnə cookie silinir və giriş səhifəsinə yönləndirilir */
async function currentSellerRow() {
  const session = await getSeller();
  const seller = session
    ? await prisma.seller.findUnique({ where: { id: session.id } })
    : null;
  if (!session || !seller) {
    await clearSellerCookie();
    redirect("/seller/login");
  }
  return seller;
}

type SellerRow = Awaited<ReturnType<typeof currentSellerRow>>;

/** Cari şifrə yoxlaması — girişlə eyni kilidləmə qaydası ilə */
function checkCurrentPassword(seller: SellerRow, password: string) {
  return checkPassword(seller, password, ({ failedLogins, lockedUntil }) =>
    prisma.seller.update({ where: { id: seller.id }, data: { failedLogins, lockedUntil } }),
  );
}

/** Satıcı yalnız öz mesajının oxundu nişanını dəyişir */
export async function setSellerMessageRead(formData: FormData): Promise<void> {
  const seller = await getSeller();
  if (!seller) redirect("/seller/login?expired=1");
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.contactMessage.updateMany({
    where: { id, sellerId: seller.id },
    data: { sellerReadAt: formData.get("read") === "1" ? new Date() : null },
  });
  revalidatePath("/seller", "layout");
  revalidatePath("/admin/messages");
}

export async function updateSellerProfile(
  _prev: SellerFormState,
  formData: FormData,
): Promise<SellerFormState> {
  const seller = await currentSellerRow();

  const parsed = sellerProfileSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { fullName, email, phone } = parsed.data;

  try {
    if (email !== seller.email.toLowerCase()) {
      const currentPassword = String(formData.get("currentPassword") ?? "");
      if (!currentPassword) {
        return {
          fieldErrors: { currentPassword: "E-poçtu dəyişmək üçün cari şifrəni yazın." },
        };
      }
      const result = await checkCurrentPassword(seller, currentPassword);
      if (result === "locked") return { error: LOCKED_MESSAGE };
      if (result === "invalid") return { fieldErrors: { currentPassword: WRONG_PASSWORD } };

      const other = await prisma.seller.findUnique({ where: { email }, select: { id: true } });
      if (other && other.id !== seller.id) return { fieldErrors: { email: EMAIL_TAKEN } };
    }

    await prisma.seller.update({
      where: { id: seller.id },
      data: { fullName, email, phone: phone ?? null },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { email: EMAIL_TAKEN } };
    }
    console.error("[seller/profile]", error);
    return { error: t.errors.generalBody };
  }

  await setSellerCookie({
    id: seller.id,
    email,
    fullName,
    pv: passwordVersion(seller.passwordHash),
  });
  revalidatePath("/seller", "layout");
  return { ok: true };
}

export async function changeSellerPassword(
  _prev: SellerFormState,
  formData: FormData,
): Promise<SellerFormState> {
  const seller = await currentSellerRow();

  const parsed = passwordChangeSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { currentPassword, newPassword } = parsed.data;

  let passwordHash: string;
  try {
    const result = await checkCurrentPassword(seller, currentPassword);
    if (result === "locked") return { error: LOCKED_MESSAGE };
    if (result === "invalid") return { fieldErrors: { currentPassword: WRONG_PASSWORD } };
    if (newPassword === currentPassword) {
      return { fieldErrors: { newPassword: "Yeni şifrə köhnəsindən fərqli olmalıdır." } };
    }

    passwordHash = await hashPassword(newPassword);
    await prisma.seller.update({
      where: { id: seller.id },
      data: { passwordHash, failedLogins: 0, lockedUntil: null },
    });
  } catch (error) {
    console.error("[seller/password]", error);
    return { error: t.errors.generalBody };
  }

  // Digər cihazlardakı sessiyalar etibarsız olur, bu cihaz daxil olmuş qalır
  await setSellerCookie({
    id: seller.id,
    email: seller.email,
    fullName: seller.fullName,
    pv: passwordVersion(passwordHash),
  });
  return { ok: true };
}
