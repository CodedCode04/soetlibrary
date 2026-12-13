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

  return { auth, permissions };
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const { id } = await context.params;
  if (!id) return NextResponse.json({ error: "Student id is required." }, { status: 400 });

  let body: {
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    section?: unknown;
  };

  try {
    body = (await req.json()) as {
      name?: unknown;
      email?: unknown;
      phone?: unknown;
      section?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const patch = {
    name,
    email: typeof body.email === "string" && body.email.trim() ? body.email.trim() : null,
    phone: typeof body.phone === "string" && body.phone.trim() ? body.phone.trim() : null,
    section: typeof body.section === "string" && body.section.trim() ? body.section.trim() : null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await admin
    .from("students_master")
    .update(patch)
    .eq("id", id)
    .select("id,roll_no,name,email,phone,branch,batch,course,semester,current_year,is_registered,is_active,section")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to update student." }, { status: 500 });
  }

  return NextResponse.json({ success: true, student: data });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const { id } = await context.params;
  if (!id) return NextResponse.json({ error: "Student id is required." }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin.from("students_master").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to delete student." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
