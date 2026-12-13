import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

type RequestBody = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  employee_id?: unknown;
  department?: unknown;
  designation?: unknown;
  reason?: unknown;
  password?: unknown;
  confirm_password?: unknown;
};

const FACULTY_KEY = "show_faculty_request";

function parseBoolean(value: string | null | undefined, fallback = true) {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
}

async function getRequestEnabled(admin: ReturnType<typeof createAdminClient>) {
  const { data } = await admin
    .from("app_settings")
    .select("setting_value")
    .eq("setting_key", FACULTY_KEY)
    .maybeSingle();

  return parseBoolean(data?.setting_value, true);
}

async function notifyAdmins(admin: ReturnType<typeof createAdminClient>, message: string, title: string) {
  const { data: admins } = await admin.from("users").select("id").eq("role", "admin").eq("is_removed", false);
  if (!admins || admins.length === 0) return;

  const rows = admins.map((item) => ({
    user_id: item.id,
    type: "access_request",
    title,
    message,
    is_read: false,
  }));

  await admin.from("notifications").insert(rows);
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const employeeId = typeof body.employee_id === "string" ? body.employee_id.trim() : "";
  const department = typeof body.department === "string" ? body.department.trim() : "";
  const designation = typeof body.designation === "string" ? body.designation.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const confirmPassword = typeof body.confirm_password === "string" ? body.confirm_password : "";

  if (!name || !email || !password) {
    return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  if (password !== confirmPassword) {
    return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
  }

  const admin = createAdminClient();
  const enabled = await getRequestEnabled(admin);
  if (!enabled) {
    return NextResponse.json({ error: "Faculty access requests are currently disabled." }, { status: 403 });
  }

  const { data: existingRequest } = await admin
    .from("faculty_requests")
    .select("id,status")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingRequest) {
    if (existingRequest.status === "pending") {
      return NextResponse.json({ error: "A request with this email is already pending. You can login to check status." }, { status: 409 });
    }
    if (existingRequest.status === "approved") {
      return NextResponse.json({ error: "This email has already been approved. Please login." }, { status: 409 });
    }
    return NextResponse.json({ error: "A previous request was rejected. Contact admin for more information." }, { status: 409 });
  }

  const { data: existingUser } = await admin
    .from("users")
    .select("id,role,is_removed")
    .eq("email", email)
    .maybeSingle();

  if (existingUser) {
    const existingRole = String(existingUser.role ?? "").toLowerCase();
    const isRemoved = existingUser.is_removed === true;

    // Block active admins/faculty from re-applying. Allow soft-deleted users to re-apply.
    if (!isRemoved && (existingRole === "admin" || existingRole === "faculty")) {
      return NextResponse.json({ error: "This email is already registered as faculty/admin. Please login." }, { status: 409 });
    }

    // Reset soft-delete flag and mark as pending for re-activation
    await admin
      .from("users")
      .update({
        approval_status: "pending",
        pending_role: "faculty",
        is_removed: false,           // re-activate soft-deleted account
        removed_at: null,
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingUser.id);

    await admin.from("faculty_requests").insert({
      name,
      email,
      phone,
      employee_id: employeeId || null,
      department: department || null,
      designation: designation || null,
      reason,
      status: "pending",
      existing_user_id: existingUser.id,
      original_role: existingRole,
    });

    await notifyAdmins(
      admin,
      `Faculty Access Request: ${name} (${email}) - ${isRemoved ? "previously removed user re-applying" : "existing user requesting role upgrade"}.`,
      "Faculty Access Request (Existing User)",
    );

    return NextResponse.json({
      success: true,
      message: "Your request has been submitted. Your account is now pending approval. You can login to check status.",
    });
  }

  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (created.error || !created.data.user) {
    return NextResponse.json({ error: created.error?.message || "Failed to create account." }, { status: 500 });
  }

  await admin.from("users").insert({
    id: created.data.user.id,
    email,
    name,
    phone,
    role: "faculty",
    is_active: true,
    profile_completed: true,
    auth_provider: "email",
    password_set: true,
    approval_status: "pending",
    pending_role: "faculty",
  });

  await admin.from("faculty_requests").insert({
    name,
    email,
    phone,
    employee_id: employeeId || null,
    department: department || null,
    designation: designation || null,
    reason,
    status: "pending",
  });

  await notifyAdmins(
    admin,
    `New Faculty Access Request: ${name} (${email}) requested faculty access.`,
    "New Faculty Access Request",
  );

  return NextResponse.json({
    success: true,
    message: "Your account has been created and request submitted. You can login to check approval status.",
  });
}
