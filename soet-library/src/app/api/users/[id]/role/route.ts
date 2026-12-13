import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteParams = { params: Promise<{ id: string }> };

const allowedRoles = new Set(["student", "librarian", "faculty", "admin"]);

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (permissions.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: admin access required." }, { status: 403 });
  }

  let body: { role?: unknown };
  try {
    body = (await req.json()) as { role?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const role = typeof body.role === "string" ? body.role.toLowerCase().trim() : "";
  if (!allowedRoles.has(role)) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }

  if (id === auth.user_id) {
    return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin
    .from("users")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (targetError) {
    return NextResponse.json({ error: targetError.message || "Failed to load user." }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const { error } = await admin.from("users").update({ role }).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message || "Failed to update role." }, { status: 500 });
  }

  return NextResponse.json({ success: true, role });
}
