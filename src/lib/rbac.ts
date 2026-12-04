import type { AdminRole } from "@prisma/client";

/**
 * Rol → icazə cədvəli.
 * Bu fayl həm server, həm klient tərəfdən import oluna bilər (yan təsir yoxdur).
 * Faktiki yoxlama HƏMİŞƏ serverdə `requirePermission()` ilə aparılır —
 * klientdəki `can()` yalnız UI-nı gizlətmək üçündür.
 */

export type Permission =
  | "dashboard.read"
  | "product.read"
  | "product.write"
  | "product.delete"
  | "order.read"
  | "order.write"
  | "customer.read"
  | "content.read"
  | "content.write"
  | "content.delete"
  | "discount.read"
  | "discount.write"
  | "discount.delete"
  | "review.read"
  | "review.write"
  | "user.read"
  | "user.write"
  | "user.delete";

const ALL: Permission[] = [
  "dashboard.read",
  "product.read",
  "product.write",
  "product.delete",
  "order.read",
  "order.write",
  "customer.read",
  "content.read",
  "content.write",
  "content.delete",
  "discount.read",
  "discount.write",
  "discount.delete",
  "review.read",
  "review.write",
  "user.read",
  "user.write",
  "user.delete",
];

/**
 * İcazələr FAIL-CLOSED-dur: siyahıda olmayan hər şey qadağandır.
 * Yeni icazə əlavə edəndə mütləq lazım olan rollara əlavə edin.
 */
const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  SUPERADMIN: ALL,
  ADMIN: [
    "dashboard.read",
    "product.read",
    "product.write",
    "product.delete",
    "order.read",
    "order.write",
    "customer.read",
    "content.read",
    "content.write",
    "content.delete",
    "discount.read",
    "discount.write",
    "discount.delete",
    "review.read",
    "review.write",
  ],
  EDITOR: [
    "dashboard.read",
    "product.read",
    "product.write",
    "order.read",
    "content.read",
    "content.write",
    "review.read",
    "review.write",
  ],
  VIEWER: [
    "dashboard.read",
    "product.read",
    "order.read",
    "customer.read",
    "content.read",
    "discount.read",
    "review.read",
  ],
};

export function can(role: AdminRole | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  const list = ROLE_PERMISSIONS[role];
  if (!list) return false;
  return list.includes(permission);
}

export function permissionsFor(role: AdminRole | undefined | null): readonly Permission[] {
  if (!role) return [];
  return ROLE_PERMISSIONS[role] ?? [];
}
