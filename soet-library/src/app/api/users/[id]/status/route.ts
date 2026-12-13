import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type RouteParams = { params: Promise<{ id: string }> };

type StatusBody = { is_active?: unknown };

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 });
  }

  let body: StatusBody;
  try {
    body = (await req.json()) as StatusBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.is_active !== "boolean") {
    return NextResponse.json({ error: "is_active must be a boolean value." }, { status: 400 });
  }

  if (id === auth.user_id) {
    return NextResponse.json({ error: "You cannot change your own status." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin
    .from("users")
    .select("id,role")
    .eq("id", id)
    .maybeSingle();

  if (targetError) {
    return NextResponse.json({ error: targetError.message || "Failed to load user." }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (target.role === "admin" && permissions.role !== "admin") {
    return NextResponse.json({ error: "Only admins can modify admin accounts." }, { status: 403 });
  }

  const { error } = await admin.from("users").update({ is_active: body.is_active }).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message || "Failed to update status." }, { status: 500 });
  }

  return NextResponse.json({ success: true, is_active: body.is_active });
}
