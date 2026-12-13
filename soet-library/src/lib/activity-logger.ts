import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Log an action to the activity_logs table.
 * This is fire-and-forget — errors are silently swallowed so they never
 * interrupt the main request flow.
 *
 * @param userId    - Supabase auth user id (null for system events)
 * @param action    - Action code e.g. "BOOK_ISSUED", "SECURITY_LOGIN_SUCCESS"
 * @param details   - Human readable description
 * @param ipAddress - Client IP address (optional)
 */
export async function logActivity(
  userId: string | null,
  action: string,
  details: string,
  ipAddress?: string | null,
): Promise<void> {
  try {
    const admin = createAdminClient();
    if (!admin) return;

    await admin.from("activity_logs").insert({
      user_id:    userId ?? null,
      action,
      details,
      ip_address: ipAddress ?? null,
      created_at: new Date().toISOString(),
    });
  } catch {
    // Never throw — logging must never break the main flow
  }
}

// ── Convenience helpers for common events ──────────────────────────────────

export const ActivityAction = {
  // Security / Auth
  LOGIN_SUCCESS:    "SECURITY_LOGIN_SUCCESS",
  LOGIN_FAILED:     "SECURITY_LOGIN_FAILED",
  LOGOUT:           "SECURITY_LOGOUT",
  PASSWORD_CHANGE:  "SECURITY_PASSWORD_CHANGE",
  ROLE_CHANGE:      "SECURITY_ROLE_CHANGE",

  // Books
  BOOK_ISSUED:      "BOOK_ISSUED",
  BOOK_RETURNED:    "BOOK_RETURNED",
  BOOK_ADDED:       "BOOK_ADDED",
  BOOK_UPDATED:     "BOOK_UPDATED",
  BOOK_DELETED:     "BOOK_DELETED",

  // Users
  USER_CREATED:     "USER_CREATED",
  USER_UPDATED:     "USER_UPDATED",
  USER_DELETED:     "USER_DELETED",
  USER_RESTORED:    "USER_RESTORED",
  ROLE_APPROVED:    "SECURITY_ROLE_CHANGE",
} as const;
