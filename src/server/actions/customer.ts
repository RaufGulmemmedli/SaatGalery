"use server";

import { redirect, RedirectType } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { clearCustomerCookie, getCustomer, passwordVersion, setCustomerCookie } from "@/lib/auth";
import {
  burnPasswordCheck,
  checkPassword,
  LOCK_HINT,
  LOCKED_MESSAGE,
  takeIpAttempt,
  TOO_MANY_MESSAGE,
} from "@/lib/login-guard";
import { getReferral } from "@/lib/referral";
import {
  customerLoginSchema,
  customerRegisterSchema,
  fieldErrors,
  passwordChangeSchema,
  type FieldErrors,
} from "@/lib/validators";
import { ACCOUNT_PATH, safeNextPath } from "@/components/customer/next-path";

export type AuthState = {
  error?: string;
  errors?: FieldErrors;
  /** Qeydiyyat: nömrə artıq mövcuddur — girişə keçid təklif olunur */
  phoneTaken?: boolean;
};

export type PasswordState = { ok?: boolean; error?: string; errors?: FieldErrors };

const INVALID_LOGIN = `Telefon nömrəsi və ya şifrə yanlışdır. ${LOCK_HINT}`;
const INACTIVE_ACCOUNT = "Hesabınız deaktiv edilib. Mağaza ilə əlaqə saxlayın.";
const GENERIC_ERROR = "Xəta baş verdi. Bir az sonra yenidən yoxlayın.";

const PHONE_TAKEN: AuthState = {
  phoneTaken: true,
  errors: { phone: "Bu nömrə artıq qeydiyyatdan keçib." },
};

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function registerCustomer(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = customerRegisterSchema.safeParse({
    fullName: text(formData, "fullName"),
    phone: text(formData, "phone"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { fullName, phone, password } = parsed.data;

  try {
    if (!(await takeIpAttempt("register"))) return { error: TOO_MANY_MESSAGE };

    const existing = await prisma.customer.findUnique({ where: { phone }, select: { id: true } });
    if (existing) return PHONE_TAKEN;

    const passwordHash = await hashPassword(password);
    const customer = await prisma.customer.create({
      data: {
        fullName,
        phone,
        passwordHash,
        sellerId: (await getReferral())?.sellerId ?? null,
        lastLoginAt: new Date(),
      },
      select: { id: true },
    });

    await setCustomerCookie({
      id: customer.id,
      phone,
      fullName,
      pv: passwordVersion(passwordHash),
    });
  } catch (error) {
    // Eyni nömrə ilə paralel iki qeydiyyat
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return PHONE_TAKEN;
    }
    console.error("[customer/register]", error);
    return { error: GENERIC_ERROR };
  }

  redirect(safeNextPath(formData.get("next")) ?? ACCOUNT_PATH, RedirectType.replace);
}

export async function loginCustomer(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = customerLoginSchema.safeParse({
    phone: text(formData, "phone"),
    password: text(formData, "password"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { phone, password } = parsed.data;

  try {
    const release = await takeIpAttempt("login:customer");
    if (!release) return { error: TOO_MANY_MESSAGE };

    const customer = await prisma.customer.findUnique({ where: { phone } });
    if (!customer) {
      await burnPasswordCheck(password);
      return { error: INVALID_LOGIN };
    }

    const result = await checkPassword(customer, password, (patch) =>
      prisma.customer.update({ where: { id: customer.id }, data: patch }),
    );
    if (result !== "ok") return { error: INVALID_LOGIN };
    await release();
    // Yalnız düzgün şifrədən sonra bildirilir
    if (!customer.isActive) return { error: INACTIVE_ACCOUNT };

    // Sonuncu girişdəki satıcı linki qalib gəlir; link yoxdursa əvvəlki qalır.
    // Admin müştərini köçürübsə, köçürmədən əvvəl açılmış link nəzərə alınmır.
    const referral = await getReferral();
    if (referral) {
      await prisma.customer.updateMany({
        where: {
          id: customer.id,
          OR: [{ sellerMovedAt: null }, { sellerMovedAt: { lt: referral.clickedAt } }],
        },
        data: { sellerId: referral.sellerId },
      });
    }

    await setCustomerCookie({
      id: customer.id,
      phone: customer.phone,
      fullName: customer.fullName,
      pv: passwordVersion(customer.passwordHash),
    });
  } catch (error) {
    console.error("[customer/login]", error);
    return { error: GENERIC_ERROR };
  }

  redirect(safeNextPath(formData.get("next")) ?? ACCOUNT_PATH, RedirectType.replace);
}

export async function logoutCustomer(): Promise<void> {
  await clearCustomerCookie();
  redirect("/");
}

export async function changeCustomerPassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const session = await getCustomer();
  if (!session) redirect("/login?expired=1&next=%2Faccount");

  const parsed = passwordChangeSchema.safeParse({
    currentPassword: text(formData, "currentPassword"),
    newPassword: text(formData, "newPassword"),
    confirmPassword: text(formData, "confirmPassword"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const { currentPassword, newPassword } = parsed.data;

  try {
    const customer = await prisma.customer.findUnique({ where: { id: session.id } });
    if (!customer) return { error: GENERIC_ERROR };

    // Cari şifrənin təxmin edilməsi də eyni kilid qaydasına tabedir.
    const result = await checkPassword(
      customer,
      currentPassword,
      ({ failedLogins, lockedUntil }) =>
        prisma.customer.update({
          where: { id: customer.id },
          data: { failedLogins, lockedUntil },
        }),
    );
    if (result === "locked") return { error: LOCKED_MESSAGE };
    if (result !== "ok") return { errors: { currentPassword: "Cari şifrə yanlışdır." } };

    if (newPassword === currentPassword) {
      return { errors: { newPassword: "Yeni şifrə cari şifrədən fərqli olmalıdır." } };
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.customer.update({ where: { id: customer.id }, data: { passwordHash } });

    // Digər cihazlardakı sessiyalar ləğv olunur, bu cihaz daxil qalır.
    await setCustomerCookie({
      id: customer.id,
      phone: customer.phone,
      fullName: customer.fullName,
      pv: passwordVersion(passwordHash),
    });
    return { ok: true };
  } catch (error) {
    console.error("[customer/password]", error);
    return { error: GENERIC_ERROR };
  }
}
