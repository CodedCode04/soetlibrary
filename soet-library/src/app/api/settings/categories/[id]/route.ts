import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

async function requireStaff(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
  }

  return { auth };
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Category id is required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("categories").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to delete category." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
