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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Faculty user id is required." }, { status: 400 });
  }

  let body: { faculty_privileges_enabled?: unknown };

  try {
    body = (await req.json()) as { faculty_privileges_enabled?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.faculty_privileges_enabled !== "boolean") {
    return NextResponse.json({ error: "faculty_privileges_enabled must be a boolean." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: existing, error: existingError } = await admin
    .from("users")
    .select("id,role")
    .eq("id", id)
    .maybeSingle();

  if (existingError || !existing) {
    return NextResponse.json({ error: existingError?.message || "Faculty user not found." }, { status: 404 });
  }

  if (existing.role !== "faculty") {
    return NextResponse.json({ error: "Target user is not a faculty account." }, { status: 400 });
  }

  const { error } = await admin
    .from("users")
    .update({
      faculty_privileges_enabled: body.faculty_privileges_enabled,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to update faculty privileges." }, { status: 500 });
  }

  return NextResponse.json({ success: true, faculty_privileges_enabled: body.faculty_privileges_enabled });
}
