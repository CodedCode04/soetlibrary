import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { logActivity, ActivityAction } from "@/lib/activity-logger";

async function requireAdmin(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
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
  if (!id) return NextResponse.json({ error: "Request id is required." }, { status: 400 });

  let body: { status?: unknown; rejection_reason?: unknown };
  try {
    body = (await req.json()) as { status?: unknown; rejection_reason?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const status = body.status;
  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json({ error: "status must be either approved or rejected." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existing, error: existingError } = await admin
    .from("faculty_requests")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (existingError || !existing) {
    return NextResponse.json({ error: existingError?.message || "Request not found." }, { status: 404 });
  }

  const patch: Record<string, unknown> = {
    status,
    reviewed_by: guard.auth.user_id,
    reviewed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (status === "rejected") {
    patch.rejection_reason = typeof body.rejection_reason === "string" ? body.rejection_reason.trim() : null;
  } else {
    patch.rejection_reason = null;
  }

  const { error: updateError } = await admin
    .from("faculty_requests")
    .update(patch)
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message || "Failed to update request." }, { status: 500 });
  }

  if (status === "approved") {
    let userId: string | null = existing.existing_user_id ?? null;

    if (!userId && typeof existing.email === "string") {
      const { data: userByEmail } = await admin
        .from("users")
        .select("id")
        .eq("email", existing.email)
        .maybeSingle();
      userId = userByEmail?.id ?? null;
    }

    if (userId) {
      await admin
        .from("users")
        .update({
          role: "faculty",
          approval_status: "approved",
          pending_role: null,
          faculty_privileges_enabled: true,
          is_active: true,
          is_removed: false,          // re-activate if user was soft-deleted
          removed_at: null,
          profile_completed: true,    // prevent redirect to complete-profile
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      await logActivity(
        guard.auth.user_id,
        ActivityAction.ROLE_APPROVED,
        `Approved faculty request for ${existing.email} (User ID: ${userId})`,
        req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip"),
      );
    }
  }

  return NextResponse.json({ success: true });
}
