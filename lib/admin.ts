import { requireRole, type SessionUserRecord } from "@/lib/rbac";

/** A signed-in admin or owner. */
export type Admin = SessionUserRecord;

/**
 * The signed-in admin or owner, or `null` for everyone else.
 * Reads the verified session cookie and checks the live database role + `OWNER_EMAIL`.
 */
export async function getAdmin(): Promise<Admin | null> {
  return requireRole(["admin", "owner"]);
}

/**
 * The single signed-in owner (configured via `OWNER_EMAIL`), or `null`.
 */
export async function getOwner(): Promise<Admin | null> {
  return requireRole(["owner"]);
}
