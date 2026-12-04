import type { AdminRole } from "@prisma/client";

/**
 * Rol → icazə cədvəli. Server və klient tərəfdən import oluna bilər.
 * Faktiki yoxlama HƏMİŞƏ serverdə `requirePermission()` ilə aparılır.
 */

const ALL = [
  "dashboard.read",
  "product.read",
  "product.write",
  "product.delete",
  "request.read",
  "request.write",
  "request.documents",
  "seller.read",
  "seller.write",
  "customer.read",
  "customer.write",
  "content.read",
  "content.write",
  "content.delete",
  "user.read",
  "user.write",
  "user.delete",
] as const;

export type Permission = (typeof ALL)[number];

/** FAIL-CLOSED: siyahıda olmayan hər şey qadağandır. */
const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  SUPERADMIN: ALL,
  ADMIN: ALL.filter((p) => !p.startsWith("user.")),
  EDITOR: ["dashboard.read", "product.read", "product.write", "content.read", "content.write"],
  VIEWER: ["dashboard.read", "product.read", "content.read"],
};

export function can(role: AdminRole | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function permissionsFor(role: AdminRole | undefined | null): readonly Permission[] {
  if (!role) return [];
  return ROLE_PERMISSIONS[role] ?? [];
}
