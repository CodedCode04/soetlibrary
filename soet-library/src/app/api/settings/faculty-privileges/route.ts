import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

async function requireAdmin(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const permissions = await resolveApiPermissions(auth);
  if (permissions.role !== "admin") {
    return { error: NextResponse.json({ error: "Forbidden: admin access required." }, { status: 403 }) };
  }

  return { auth };
}

export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  const admin = createAdminClient();

  const { data, error } = await admin
    .from("users")
    .select("id,name,email,department,branch,is_active,faculty_privileges_enabled,approval_status,created_at")
    .eq("role", "faculty")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load faculty users." }, { status: 500 });
  }

  return NextResponse.json({
    faculty: (data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      email: item.email,
      department: item.department,
      branch: item.branch,
      is_active: Boolean(item.is_active),
      approval_status: item.approval_status ?? "approved",
      faculty_privileges_enabled: typeof item.faculty_privileges_enabled === "boolean"
        ? item.faculty_privileges_enabled
        : true,
    })),
  });
}
