"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AuthError, requirePermission } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  fieldErrors,
  isWeakPassword,
  sellerSchema,
  WEAK_PASSWORD_MESSAGE,
  type FieldErrors,
} from "@/lib/validators";
import { OPEN_STATUSES } from "@/server/queries/admin-people";
import { t } from "@/lib/i18n";

export type PeopleFormState = {
  ok?: boolean;
  message?: string;
  errors?: FieldErrors;
  /** Yeni yaradılan satıcı */
  created?: { id: string; email: string; code: string };
};

const CHECK_FIELDS = "Qeyd olunan sahələri yoxlayın.";
const SESSION_EXPIRED = "Sessiya bitib. Səhifəni yeniləyib yenidən daxil olun.";
const CODE_LOCKED =
  "Bu link artıq istifadə olunub, kodu dəyişmək olmaz: paylaşılmış link və QR kodlar işləməlidir.";

function fd(form: FormData, key: string): string | undefined {
  const v = form.get(key);
  return typeof v === "string" ? v : undefined;
}

function failure(error: unknown): PeopleFormState {
  if (error instanceof AuthError) {
    return {
      ok: false,
      message: error.kind === "unauthenticated" ? SESSION_EXPIRED : t.admin.noPermission,
    };
  }
  console.error("[admin/people]", error);
  return { ok: false, message: t.errors.generalBody };
}

/** Nəticə qaytarmayan action-lar: sessiya bitibsə girişə yönləndirilir */
function voidFailure(action: string, error: unknown): void {
  if (error instanceof AuthError && error.kind === "unauthenticated") {
    redirect("/admin/login?expired=1");
  }
  console.error(`[admin/${action}]`, error);
}

function passwordError(password: string): string | null {
  if (password.length < 8) return t.errors.tooShort(8);
  // bcrypt yalnız ilk 72 baytı nəzərə alır
  if (password.length > 72) return t.errors.tooLong(72);
  if (isWeakPassword(password)) return WEAK_PASSWORD_MESSAGE;
  return null;
}

/* ----------------------------------------------------------------- satıcılar */

function parseSeller(form: FormData) {
  return sellerSchema.safeParse({
    id: fd(form, "id"),
    fullName: fd(form, "fullName") ?? "",
    email: fd(form, "email") ?? "",
    phone: fd(form, "phone"),
    code: fd(form, "code") ?? "",
    password: fd(form, "password"),
    isActive: "true",
  });
}

async function takenFields(email: string, code: string, ignoreId?: string): Promise<FieldErrors> {
  const rows = await prisma.seller.findMany({
    where: { OR: [{ email }, { code }], ...(ignoreId ? { id: { not: ignoreId } } : {}) },
    select: { email: true, code: true },
  });
  const errors: FieldErrors = {};
  if (rows.some((r) => r.email === email)) errors.email = "Bu e-poçtla satıcı artıq mövcuddur.";
  if (rows.some((r) => r.code === code)) errors.code = "Bu link kodu artıq istifadə olunur.";
  return errors;
}

function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createSeller(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("seller.write");

    const parsed = parseSeller(form);
    if (!parsed.success)
      return { ok: false, message: CHECK_FIELDS, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    if (!d.password)
      return { ok: false, message: CHECK_FIELDS, errors: { password: t.errors.tooShort(8) } };

    const taken = await takenFields(d.email, d.code);
    if (Object.keys(taken).length) return { ok: false, message: CHECK_FIELDS, errors: taken };

    const seller = await prisma.seller.create({
      data: {
        fullName: d.fullName,
        email: d.email,
        phone: d.phone ?? null,
        code: d.code,
        passwordHash: await hashPassword(d.password),
        isActive: true,
      },
      select: { id: true, email: true, code: true },
    });

    revalidatePath("/admin", "layout");
    return { ok: true, message: "Satıcı hesabı yaradıldı.", created: seller };
  } catch (error) {
    if (isUniqueViolation(error))
      return { ok: false, message: "Bu e-poçt və ya link kodu artıq istifadə olunur." };
    return failure(error);
  }
}

export async function updateSeller(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("seller.write");

    const parsed = parseSeller(form);
    if (!parsed.success)
      return { ok: false, message: CHECK_FIELDS, errors: fieldErrors(parsed.error) };

    const d = parsed.data;
    if (!d.id) return { ok: false, message: t.errors.generalBody };

    const current = await prisma.seller.findUnique({
      where: { id: d.id },
      select: { code: true, _count: { select: { visits: true, requests: true, messages: true } } },
    });
    if (!current) return { ok: false, message: "Satıcı tapılmadı." };
    // İstifadə olunmuş kod dəyişmir: linklər qırılmır və kod başqasına keçə bilmir
    const { visits, requests, messages } = current._count;
    if (d.code !== current.code && visits + requests + messages > 0) {
      return { ok: false, message: CHECK_FIELDS, errors: { code: CODE_LOCKED } };
    }

    const taken = await takenFields(d.email, d.code, d.id);
    if (Object.keys(taken).length) return { ok: false, message: CHECK_FIELDS, errors: taken };

    // Şifrə və aktivlik ayrıca əməliyyatlarla dəyişir
    await prisma.seller.update({
      where: { id: d.id },
      data: { fullName: d.fullName, email: d.email, phone: d.phone ?? null, code: d.code },
    });

    revalidatePath("/admin", "layout");
    return { ok: true, message: "Satıcı məlumatları yadda saxlanıldı." };
  } catch (error) {
    if (isUniqueViolation(error))
      return { ok: false, message: "Bu e-poçt və ya link kodu artıq istifadə olunur." };
    return failure(error);
  }
}

export async function resetSellerPassword(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("seller.write");
    const id = fd(form, "id");
    const password = fd(form, "password") ?? "";
    if (!id) return { ok: false, message: t.errors.generalBody };

    const error = passwordError(password);
    if (error) return { ok: false, errors: { password: error } };

    await prisma.seller.update({
      where: { id },
      data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null },
    });

    revalidatePath("/admin", "layout");
    return { ok: true, message: "Şifrə yeniləndi. Satıcının köhnə sessiyaları bağlandı." };
  } catch (error) {
    return failure(error);
  }
}

export async function setSellerActive(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("seller.write");
    const id = fd(form, "id");
    if (!id) return { ok: false, message: t.errors.generalBody };
    const active = fd(form, "active") === "1";

    await prisma.seller.update({
      where: { id },
      data: active ? { isActive: true, failedLogins: 0, lockedUntil: null } : { isActive: false },
    });

    revalidatePath("/admin", "layout");
    return { ok: true, message: active ? "Satıcı aktiv edildi." : "Satıcı deaktiv edildi." };
  } catch (error) {
    return failure(error);
  }
}

/** Bir satıcının bütün açıq sorğularını başqasına (və ya təyin edilməmişlərə) köçürür. */
export async function moveSellerRequests(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("seller.write");
    const me = await requirePermission("request.write");

    const fromId = fd(form, "fromId");
    const target = fd(form, "toId");
    if (!fromId) return { ok: false, message: t.errors.generalBody };
    if (!target) return { ok: false, errors: { toId: "Kimə köçürüləcəyini seçin." } };
    if (target === fromId) return { ok: false, errors: { toId: "Başqa satıcı seçin." } };
    const moveCustomers = fd(form, "moveCustomers") === "on";

    const [from, to] = await Promise.all([
      prisma.seller.findUnique({ where: { id: fromId }, select: { fullName: true } }),
      target === "none"
        ? null
        : prisma.seller.findFirst({
            where: { id: target, isActive: true },
            select: { id: true, fullName: true },
          }),
    ]);
    if (!from) return { ok: false, message: "Satıcı tapılmadı." };
    if (target !== "none" && !to)
      return { ok: false, errors: { toId: "Seçilən satıcı aktiv deyil." } };

    const toId = to?.id ?? null;
    const note = `${from.fullName} → ${to?.fullName ?? "Təyin edilməyib"}`;

    const moved = await prisma.$transaction(async (tx) => {
      const open = await tx.creditRequest.findMany({
        where: { sellerId: fromId, status: { in: OPEN_STATUSES } },
        select: { id: true },
      });

      if (open.length) {
        await tx.creditRequest.updateMany({
          where: { id: { in: open.map((r) => r.id) } },
          data: { sellerId: toId },
        });
        await tx.creditRequestEvent.createMany({
          data: open.map((r) => ({
            requestId: r.id,
            type: "ASSIGNED" as const,
            note,
            actorKind: "ADMIN" as const,
            actorId: me.id,
            actorName: me.fullName,
          })),
        });
      }

      // `sellerMovedAt`: köhnə link cookie-si köçürməni geri qaytara bilməsin
      const customers = moveCustomers
        ? await tx.customer.updateMany({
            where: { sellerId: fromId },
            data: { sellerId: toId, sellerMovedAt: new Date() },
          })
        : { count: 0 };

      return { requests: open.length, customers: customers.count };
    });

    revalidatePath("/admin", "layout");
    revalidatePath("/seller", "layout");
    return {
      ok: true,
      message:
        `${moved.requests} açıq sorğu köçürüldü.` +
        (moveCustomers ? ` ${moved.customers} müştəri də köçürüldü.` : ""),
    };
  } catch (error) {
    return failure(error);
  }
}

/* ---------------------------------------------------------------- müştərilər */

export async function resetCustomerPassword(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("customer.write");
    const id = fd(form, "id");
    const password = fd(form, "password") ?? "";
    if (!id) return { ok: false, message: t.errors.generalBody };

    const error = passwordError(password);
    if (error) return { ok: false, errors: { password: error } };

    await prisma.customer.update({
      where: { id },
      data: { passwordHash: await hashPassword(password), failedLogins: 0, lockedUntil: null },
    });

    revalidatePath("/admin", "layout");
    return { ok: true, message: "Şifrə yeniləndi. Yeni şifrəni müştəriyə bildirin." };
  } catch (error) {
    return failure(error);
  }
}

export async function setCustomerActive(
  _prev: PeopleFormState,
  form: FormData,
): Promise<PeopleFormState> {
  try {
    await requirePermission("customer.write");
    const id = fd(form, "id");
    if (!id) return { ok: false, message: t.errors.generalBody };
    const active = fd(form, "active") === "1";

    await prisma.customer.update({
      where: { id },
      data: active ? { isActive: true, failedLogins: 0, lockedUntil: null } : { isActive: false },
    });

    revalidatePath("/admin", "layout");
    return { ok: true, message: active ? "Müştəri aktiv edildi." : "Müştəri deaktiv edildi." };
  } catch (error) {
    return failure(error);
  }
}

/* ------------------------------------------------------------------ mesajlar */

export async function setMessageRead(form: FormData): Promise<void> {
  try {
    await requirePermission("customer.write");
    const id = fd(form, "id");
    if (!id) return;
    await prisma.contactMessage.updateMany({
      where: { id },
      data: { isRead: fd(form, "read") === "1" },
    });
    revalidatePath("/admin", "layout");
  } catch (error) {
    voidFailure("setMessageRead", error);
  }
}

export async function markAllMessagesRead(): Promise<void> {
  try {
    await requirePermission("customer.write");
    await prisma.contactMessage.updateMany({ where: { isRead: false }, data: { isRead: true } });
    revalidatePath("/admin", "layout");
  } catch (error) {
    voidFailure("markAllMessagesRead", error);
  }
}

export async function deleteMessage(form: FormData): Promise<void> {
  try {
    await requirePermission("customer.write");
    const id = fd(form, "id");
    if (!id) return;
    await prisma.contactMessage.deleteMany({ where: { id } });
    revalidatePath("/admin", "layout");
  } catch (error) {
    voidFailure("deleteMessage", error);
  }
}
