import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

type AuthPayload = {
  user_id: string;
  role: string;
};

type PermissionResult = {
  role: string;
  facultyEnabled: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  isLibrarian: boolean;
};

export async function resolveApiPermissions(auth: AuthPayload): Promise<PermissionResult> {
  const admin = createAdminClient();

  const { data: userRow } = await admin
    .from("users")
    .select("role,faculty_privileges_enabled")
    .eq("id", auth.user_id)
    .maybeSingle();

  const role = typeof userRow?.role === "string"
    ? userRow.role.toLowerCase()
    : (auth.role || "student").toLowerCase();

  const facultyEnabled = typeof userRow?.faculty_privileges_enabled === "boolean"
    ? userRow.faculty_privileges_enabled
    : true;

  const isAdmin     = role === "admin";
  const isLibrarian  = role === "librarian";
  const isStaff = isAdmin || isLibrarian || (role === "faculty" && facultyEnabled);

  return {
    role,
    facultyEnabled,
    isStaff,
    isAdmin,
    isLibrarian,
  };
}
