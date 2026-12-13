import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

// DELETE /api/reports/activity-logs         → clear ALL logs
// DELETE /api/reports/activity-logs?id=xxx  → delete a single log entry
export async function DELETE(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isAdmin) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get("id");
  const admin = createAdminClient();

  if (id) {
    // Delete single entry
    const { error } = await admin.from("activity_logs").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, deleted: "single" });
  }

  // Clear ALL — delete in chunks to avoid timeout on large tables
  const { error } = await admin.from("activity_logs").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, deleted: "all" });
}
