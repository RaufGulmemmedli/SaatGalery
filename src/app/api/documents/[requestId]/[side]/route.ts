import { can, getSeller, getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readPrivateDocument } from "@/lib/storage";

/**
 * Şəxsiyyət vəsiqəsi şəkli: /api/documents/{requestId}/{front|back}
 *
 * Yalnız `request.documents` icazəli admin və ya sorğunun öz satıcısı.
 * Hər uğurlu baxış sorğu tarixçəsinə yazılır; jurnal yazılmazsa şəkil verilmir.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const SECURITY_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
} as const;

const deny = (message: string, status: number) =>
  new Response(message, {
    status,
    headers: { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
  });

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ requestId: string; side: string }> },
) {
  const { requestId, side } = await params;
  if (side !== "front" && side !== "back") return deny("Tapılmadı.", 404);

  try {
    const [admin, seller] = await Promise.all([getSession(), getSeller()]);
    if (!admin && !seller) return deny("Daxil olun.", 401);

    const select = { id: true, idFrontPath: true, idBackPath: true } as const;
    let record: { id: string; idFrontPath: string | null; idBackPath: string | null } | null = null;
    let viewer: { actorKind: "ADMIN" | "SELLER"; actorId: string; actorName: string } | null = null;

    if (admin && can(admin.role, "request.documents")) {
      record = await prisma.creditRequest.findUnique({ where: { id: requestId }, select });
      viewer = { actorKind: "ADMIN", actorId: admin.id, actorName: admin.fullName };
    } else if (seller) {
      record = await prisma.creditRequest.findFirst({
        where: { id: requestId, sellerId: seller.id },
        select,
      });
      viewer = { actorKind: "SELLER", actorId: seller.id, actorName: seller.fullName };
    } else {
      return deny("İcazəniz yoxdur.", 403);
    }

    if (!record || !viewer) return deny("Tapılmadı.", 404);

    const key = side === "front" ? record.idFrontPath : record.idBackPath;
    if (!key) return deny("Bu sifarişdə sənəd yoxdur.", 404);
    const document = await readPrivateDocument(key);
    if (!document) return deny("Fayl tapılmadı.", 404);

    await prisma.creditRequestEvent.create({
      data: {
        requestId: record.id,
        type: "DOCUMENT_VIEW",
        note: `Şəxsiyyət vəsiqəsi: ${side === "front" ? "ön üz" : "arxa üz"}`,
        ...viewer,
      },
    });

    const ext = key.slice(key.lastIndexOf(".") + 1);

    return new Response(new Uint8Array(document.bytes), {
      headers: {
        ...SECURITY_HEADERS,
        "Content-Type": document.mime,
        "Content-Length": String(document.bytes.length),
        "Content-Disposition": `inline; filename="vesiqe-${side}.${ext}"`,
      },
    });
  } catch (error) {
    console.error("[documents] sənəd oxunmadı:", error);
    return deny("Sənəd açılmadı. Yenidən cəhd edin.", 500);
  }
}
