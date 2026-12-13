import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity, ActivityAction } from "@/lib/activity-logger";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 });
  }

  if (id === auth.user_id) {
    return NextResponse.json({ error: "You cannot remove your own account." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin
    .from("users")
    .select("id,role,roll_number,student_id")
    .eq("id", id)
    .maybeSingle();

  if (targetError) {
    return NextResponse.json({ error: targetError.message || "Failed to load user." }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (target.role === "admin" && permissions.role !== "admin") {
    return NextResponse.json({ error: "Only admins can remove admin accounts." }, { status: 403 });
  }

  const { error } = await admin
    .from("users")
    .update({
      is_removed: true,
      is_active: false,
      removed_at: new Date().toISOString(),
      roll_number: null,
      student_id: null,
      profile_completed: false,
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to remove user." }, { status: 500 });
  }

  const releasePayload = { is_registered: false, registered_user_id: null };

  const { error: releaseByUserIdError } = await admin
    .from("students_master")
    .update(releasePayload)
    .eq("registered_user_id", target.id);

  if (releaseByUserIdError) {
    return NextResponse.json({ error: releaseByUserIdError.message || "Failed to release master registration." }, { status: 500 });
  }

  const rollNumber = typeof target.roll_number === "string" ? target.roll_number.trim() : "";
  if (rollNumber) {
    await admin
      .from("students_master")
      .update(releasePayload)
      .eq("roll_no", rollNumber);
  }

  await logActivity(
    auth.user_id,
    ActivityAction.USER_DELETED,
    `User ${target.id} (role: ${target.role}) removed from the system`,
    req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip"),
  );

  return NextResponse.json({ success: true });
}
