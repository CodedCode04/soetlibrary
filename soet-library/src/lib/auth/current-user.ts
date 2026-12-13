import "server-only";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { User } from "@/types";

const allowedRoles: User["role"][] = ["student", "user", "librarian", "faculty", "admin"];

function isUserRole(role: unknown): role is User["role"] {
  return typeof role === "string" && allowedRoles.includes(role as User["role"]);
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  let dbUser:
    | {
        name?: string | null;
        role?: string | null;
        phone?: string | null;
        roll_number?: string | null;
        student_id?: string | null;
        profile_completed?: boolean | null;
        faculty_privileges_enabled?: boolean | null;
        profile_pic?: string | null;
        is_removed?: boolean | null;
        is_active?: boolean | null;
      }
    | null = null;

  try {
    const admin = createAdminClient();
    if (!admin) throw new Error("Admin client not available");
    const { data, error } = await admin
      .from("users")
      .select("name,role,phone,roll_number,student_id,profile_completed,faculty_privileges_enabled,is_removed,is_active")
      .eq("id", user.id)
      .maybeSingle();
    if (error) {
      throw error;
    }
    dbUser = data ?? null;
  } catch {
    const { data } = await supabase
      .from("users")
      .select("name,role,phone,roll_number,student_id,profile_completed,faculty_privileges_enabled,is_removed,is_active")
      .eq("id", user.id)
      .maybeSingle();
    dbUser = data ?? null;
  }

  const roleFromDb = dbUser?.role;
  const roleFromMetadata = user.user_metadata?.role;
  const facultyEnabledDb = dbUser?.faculty_privileges_enabled;
  const facultyEnabledMetadata = user.user_metadata?.faculty_privileges_enabled;
  const normalizedDbRole = typeof roleFromDb === "string" ? roleFromDb.toLowerCase() : roleFromDb;
  const normalizedMetadataRole = typeof roleFromMetadata === "string" ? roleFromMetadata.toLowerCase() : roleFromMetadata;
  const resolvedRole = isUserRole(normalizedDbRole)
    ? normalizedDbRole
    : isUserRole(normalizedMetadataRole)
      ? normalizedMetadataRole
      : "student";
  const resolvedFacultyEnabled = typeof facultyEnabledDb === "boolean"
    ? facultyEnabledDb
    : typeof facultyEnabledMetadata === "boolean"
      ? facultyEnabledMetadata
      : true;

  return {
    id: user.id,
    email: user.email ?? "",
    name:
      dbUser?.name ??
      user.user_metadata?.name ??
      user.user_metadata?.full_name ??
      user.email?.split("@")[0] ??
      "User",
    role: resolvedRole,
    faculty_privileges_enabled: resolvedFacultyEnabled,
    phone: dbUser?.phone ?? user.user_metadata?.phone,
    roll_number: dbUser?.roll_number ?? user.user_metadata?.roll_number,
    student_id: dbUser?.student_id ?? user.user_metadata?.student_id,
    profile_completed: dbUser?.profile_completed ?? Boolean(user.user_metadata?.profile_completed),
    auth_provider: user.app_metadata?.provider,
    password_set: Boolean(user.user_metadata?.password_set),
    is_removed: dbUser?.is_removed ?? false,
    is_active: dbUser?.is_active ?? true,
  };
}

export function isStaffRole(role: User["role"], facultyEnabled = true) {
  if (role === "faculty") {
    return facultyEnabled;
  }
  return role === "admin" || role === "librarian";
}

export function isStaffUser(user: User | null) {
  if (!user) return false;
  return isStaffRole(user.role, user.faculty_privileges_enabled ?? true);
}

export function isAdminRole(role: User["role"]) {
  return typeof role === "string" && role.toLowerCase() === "admin";
}
