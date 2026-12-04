import type { CreditRequestStatus, Prisma } from "@prisma/client";
import { can } from "@/lib/rbac";
import type { SellerSession, SessionUser } from "@/lib/session";

/** Kim baxır — bütün sorğu sorğuları bu obyektlə məhdudlaşdırılır. */
export type Viewer =
  | { area: "admin"; id: string; name: string; canWrite: boolean; canDocuments: boolean }
  | { area: "seller"; id: string; name: string };

export type RequestArea = Viewer["area"];

export function adminViewer(user: SessionUser): Viewer {
  return {
    area: "admin",
    id: user.id,
    name: user.fullName,
    canWrite: can(user.role, "request.write"),
    canDocuments: can(user.role, "request.documents"),
  };
}

export function sellerViewer(seller: SellerSession): Viewer {
  return { area: "seller", id: seller.id, name: seller.fullName };
}

/** Satıcı YALNIZ özünə təyin edilmiş sorğuları görür və dəyişir. */
export function scopeWhere(viewer: Viewer): Prisma.CreditRequestWhereInput {
  if (viewer.area === "admin") return {};
  // Prisma `undefined` şərti nəzərə almır — boş id bütün sorğuları açmasın.
  if (!viewer.id) throw new Error("Satıcı identifikatoru boşdur.");
  return { sellerId: viewer.id };
}

export function requestsPath(area: RequestArea): "/admin/requests" | "/seller/requests" {
  return area === "admin" ? "/admin/requests" : "/seller/requests";
}

/** Hələ bağlanmamış sorğular */
export const OPEN_STATUSES: CreditRequestStatus[] = ["NEW", "CONTACTED", "REVIEWING", "APPROVED"];
