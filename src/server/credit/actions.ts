"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActorKind } from "@prisma/client";
import { AuthError, requirePermission, requireSeller } from "@/lib/auth";
import { STATUSES_NEEDING_REASON, STATUS_LABELS } from "@/lib/credit";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/rbac";
import { deletePrivateDocument } from "@/lib/storage";
import { fieldErrors, requestNoteSchema, requestStatusSchema } from "@/lib/validators";
import { formatBakuDateTime, parseBakuInput } from "@/components/requests/format";
import { adminViewer, OPEN_STATUSES, scopeWhere, sellerViewer, type Viewer } from "./scope";

export type RequestActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

const NOT_FOUND = "Sorğu tapılmadı və ya artıq sizə təyin edilməyib.";

const text = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

/**
 * `area` klientdən gəlir, lakin hər iki yol tam yoxlanılır:
 * satıcı yalnız öz sessiyası və öz sorğuları, admin yalnız `request.write` ilə.
 */
async function requireWriter(formData: FormData): Promise<Viewer> {
  if (formData.get("area") === "seller") return sellerViewer(await requireSeller());
  return adminViewer(await requirePermission("request.write"));
}

function actor(viewer: Viewer): { actorKind: ActorKind; actorId: string; actorName: string } {
  return {
    actorKind: viewer.area === "admin" ? "ADMIN" : "SELLER",
    actorId: viewer.id,
    actorName: viewer.name,
  };
}

function failure(error: unknown): RequestActionState {
  if (error instanceof AuthError) {
    return {
      message:
        error.kind === "forbidden"
          ? "Bu əməliyyat üçün icazəniz yoxdur."
          : "Sessiya bitib. Səhifəni yeniləyib yenidən daxil olun.",
    };
  }
  console.error("[credit] əməliyyat xətası:", error);
  return { message: "Əməliyyat tamamlanmadı. Yenidən cəhd edin." };
}

function refresh(requestId: string) {
  for (const base of ["/admin/requests", "/seller/requests"]) {
    revalidatePath(base);
    revalidatePath(`${base}/${requestId}`);
  }
  revalidatePath("/admin");
  revalidatePath("/seller");
  revalidatePath("/account");
}

/* ------------------------------------------------------------------ status */

export async function changeRequestStatus(
  _prev: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const viewer = await requireWriter(formData);
    const parsed = requestStatusSchema.safeParse({
      requestId: text(formData, "requestId"),
      status: text(formData, "status"),
      reason: text(formData, "reason"),
    });
    if (!parsed.success) return { errors: fieldErrors(parsed.error) };
    const { requestId, status, reason } = parsed.data;

    const current = await prisma.creditRequest.findFirst({
      where: { AND: [{ id: requestId }, scopeWhere(viewer)] },
      select: { status: true },
    });
    if (!current) return { message: NOT_FOUND };

    const seen = text(formData, "from");
    if (seen && seen !== current.status) {
      refresh(requestId);
      return {
        message: `Status artıq dəyişdirilib: ${STATUS_LABELS[current.status]}. Yoxlayıb yenidən seçin.`,
      };
    }
    if (current.status === status) return { message: "Sorğu artıq bu statusdadır." };

    const needsReason = STATUSES_NEEDING_REASON.includes(status);
    if (needsReason && (!reason || reason.length < 3)) {
      return { errors: { reason: "Səbəbi yazın (ən azı 3 simvol)." } };
    }

    const closes = !OPEN_STATUSES.includes(status);

    const saved = await prisma.$transaction(async (tx) => {
      const result = await tx.creditRequest.updateMany({
        where: { AND: [{ id: requestId, status: current.status }, scopeWhere(viewer)] },
        data: {
          status,
          closeReason: needsReason ? reason : null,
          ...(closes ? { nextCallAt: null } : {}),
        },
      });
      if (result.count === 0) return false;
      await tx.creditRequestEvent.create({
        data: { requestId, type: "STATUS", status, note: reason ?? null, ...actor(viewer) },
      });
      return true;
    });

    refresh(requestId);
    return saved
      ? { ok: true, message: `Status dəyişdirildi: ${STATUS_LABELS[status]}` }
      : { message: "Sorğu eyni anda dəyişdirildi. Yoxlayıb yenidən cəhd edin." };
  } catch (error) {
    return failure(error);
  }
}

/* ---------------------------------------------------- qeyd və zəng vaxtı */

/**
 * `intent=clear` — xatırlatmanı silir; yazılmış qeyd varsa, o da saxlanılır.
 * Əks halda qeyd və/və ya "yenidən zəng et" vaxtı (Bakı vaxtı) saxlanılır.
 */
export async function saveRequestNote(
  _prev: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const viewer = await requireWriter(formData);
    const requestId = text(formData, "requestId").trim();
    if (!requestId) return { message: NOT_FOUND };

    const clear = formData.get("intent") === "clear";
    let note = text(formData, "note").trim();
    const rawWhen = clear ? "" : text(formData, "nextCallAt").trim();

    let nextCallAt: Date | null = null;
    if (rawWhen) {
      nextCallAt = parseBakuInput(rawWhen);
      if (!nextCallAt) return { errors: { nextCallAt: "Tarix və saatı düzgün seçin." } };
      if (nextCallAt.getTime() < Date.now() - 60_000) {
        return { errors: { nextCallAt: "Keçmiş vaxt seçmək olmaz." } };
      }
    }

    if (!clear && !note && !nextCallAt) {
      return { errors: { note: "Qeyd yazın və ya zəng vaxtı seçin." } };
    }
    if (note) {
      const parsed = requestNoteSchema.safeParse({ requestId, note, nextCallAt: rawWhen });
      if (!parsed.success) return { errors: fieldErrors(parsed.error) };
      note = parsed.data.note;
    }

    const reminderLine = clear
      ? "Zəng xatırlatması silindi."
      : nextCallAt
        ? `Yenidən zəng: ${formatBakuDateTime(nextCallAt)}`
        : "";
    const eventNote = [note, reminderLine].filter(Boolean).join("\n");

    const where = { AND: [{ id: requestId }, scopeWhere(viewer)] };

    if (nextCallAt) {
      const current = await prisma.creditRequest.findFirst({ where, select: { status: true } });
      if (!current) return { message: NOT_FOUND };
      // Bağlanmış sorğunun xatırlatması "vaxtı çatan zənglər" siyahılarında görünmür
      if (!OPEN_STATUSES.includes(current.status)) {
        return { errors: { nextCallAt: "Bağlanmış sorğuya zəng vaxtı qoymaq olmur." } };
      }
    }

    const saved = await prisma.$transaction(async (tx) => {
      if (clear || nextCallAt) {
        const result = await tx.creditRequest.updateMany({ where, data: { nextCallAt } });
        if (result.count === 0) return false;
      } else if ((await tx.creditRequest.count({ where })) === 0) {
        return false;
      }
      await tx.creditRequestEvent.create({
        data: { requestId, type: "NOTE", note: eventNote, ...actor(viewer) },
      });
      return true;
    });

    if (!saved) return { message: NOT_FOUND };
    refresh(requestId);
    const cleared = note ? "Qeyd saxlanıldı, xatırlatma silindi." : "Xatırlatma silindi.";
    return { ok: true, message: clear ? cleared : "Yadda saxlanıldı." };
  } catch (error) {
    return failure(error);
  }
}

/* --------------------------------------------------- satıcı təyinatı (admin) */

export async function assignRequestSeller(
  _prev: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const viewer = adminViewer(await requirePermission("request.write"));
    const requestId = text(formData, "requestId").trim();
    const sellerId = text(formData, "sellerId").trim() || null;

    const [current, seller] = await Promise.all([
      prisma.creditRequest.findUnique({
        where: { id: requestId },
        select: { sellerId: true, seller: { select: { fullName: true } } },
      }),
      sellerId
        ? prisma.seller.findUnique({
            where: { id: sellerId },
            select: { fullName: true, isActive: true },
          })
        : null,
    ]);

    if (!current) return { message: "Sorğu tapılmadı." };
    if (sellerId && !seller) return { message: "Satıcı tapılmadı." };
    if (current.sellerId === sellerId) return { message: "Təyinat dəyişməyib." };
    if (seller && !seller.isActive) return { message: "Deaktiv satıcıya sorğu təyin etmək olmaz." };

    await prisma.$transaction([
      prisma.creditRequest.update({ where: { id: requestId }, data: { sellerId } }),
      prisma.creditRequestEvent.create({
        data: {
          requestId,
          type: "ASSIGNED",
          note: `${current.seller?.fullName ?? "Təyin edilməyib"} → ${seller?.fullName ?? "Təyin edilməyib"}`,
          ...actor(viewer),
        },
      }),
    ]);

    refresh(requestId);
    return {
      ok: true,
      message: seller ? `Satıcıya təyin edildi: ${seller.fullName}` : "Təyinat ləğv edildi.",
    };
  } catch (error) {
    return failure(error);
  }
}

/* ------------------------------------------------- həmişəlik silmə (admin) */

/**
 * Müştərinin tələbi ilə sorğunu və vəsiqənin hər iki faylını həmişəlik silir.
 * Yalnız `request.write` + `request.documents`; sorğu nömrəsi əl ilə yazılmalıdır.
 * Əvvəl fayllar silinir: sətir getsə, silinməyən faylı sonradan tapmaq olmaz.
 */
export async function deleteRequestPermanently(
  _prev: RequestActionState,
  formData: FormData,
): Promise<RequestActionState> {
  try {
    const user = await requirePermission("request.write");
    if (!can(user.role, "request.documents")) throw new AuthError("forbidden");

    const requestId = text(formData, "requestId").trim();
    const current = requestId
      ? await prisma.creditRequest.findUnique({
          where: { id: requestId },
          select: { requestNo: true, idFrontPath: true, idBackPath: true },
        })
      : null;
    if (!current) return { message: "Sorğu tapılmadı." };

    const typed = text(formData, "confirm").trim().toUpperCase();
    if (typed !== current.requestNo.toUpperCase()) {
      return { errors: { confirm: "Sorğu nömrəsini olduğu kimi yazın." } };
    }

    const files = await Promise.allSettled(
      [current.idFrontPath, current.idBackPath]
        .filter((key) => key !== null)
        .map((key) => deletePrivateDocument(key)),
    );
    const failed = files.filter((r) => r.status === "rejected");
    if (failed.length > 0) {
      console.error(
        `[credit] vəsiqə faylı silinmədi (${current.requestNo}):`,
        failed.map((r) => r.reason),
      );
      return {
        message: "Vəsiqə faylları tam silinmədi, sorğu silinməyib. Bir az sonra yenidən cəhd edin.",
      };
    }

    try {
      // Əlaqə nömrələri, məhsullar və tarixçə bazada cascade ilə silinir
      await prisma.creditRequest.deleteMany({ where: { id: requestId } });
    } catch (error) {
      console.error(`[credit] sorğu silinmədi (${current.requestNo}):`, error);
      return {
        message: "Vəsiqə faylları silindi, amma sorğu silinmədi. Silməni yenidən təsdiqləyin.",
      };
    }

    console.info(`[credit] sorğu həmişəlik silindi: ${current.requestNo}, admin ${user.id}`);
    refresh(requestId);
  } catch (error) {
    return failure(error);
  }
  // redirect xəta atır — try/catch-dən kənarda olmalıdır
  redirect("/admin/requests?deleted=1");
}
