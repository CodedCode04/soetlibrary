import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { logActivity } from "@/lib/activity-logger";

type Scope = "all_students" | "overdue_students";

async function requireStaff(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
  }

  return { auth };
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  let body: { title?: unknown; message?: unknown; scope?: unknown };
  try {
    body = (await req.json()) as { title?: unknown; message?: unknown; scope?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const scope = body.scope as Scope;

  if (!title || !message) {
    return NextResponse.json({ error: "title and message are required." }, { status: 400 });
  }

  if (scope !== "all_students" && scope !== "overdue_students") {
    return NextResponse.json({ error: "scope must be all_students or overdue_students." }, { status: 400 });
  }

  const admin = createAdminClient();
  let targetUserIds: string[] = [];

  if (scope === "all_students") {
    const { data: users, error } = await admin
      .from("users")
      .select("id")
      .in("role", ["student", "user"])
      .eq("is_active", true);

    if (error) {
      return NextResponse.json({ error: error.message || "Failed to load student users." }, { status: 500 });
    }

    targetUserIds = (users ?? []).map((item) => item.id);
  }

  if (scope === "overdue_students") {
    const { data: overdue, error } = await admin
      .from("transactions")
      .select("user_id,due_date,status")
      .in("status", ["borrowed", "overdue"]);

    if (error) {
      return NextResponse.json({ error: error.message || "Failed to load overdue transactions." }, { status: 500 });
    }

    const now = Date.now();
    const userIdSet = new Set<string>();

    for (const item of overdue ?? []) {
      const due = item.due_date ? new Date(item.due_date).getTime() : Number.NaN;
      if (!Number.isNaN(due) && due < now && item.user_id) {
        userIdSet.add(item.user_id);
      }
    }

    targetUserIds = Array.from(userIdSet);
  }

  if (targetUserIds.length === 0) {
    return NextResponse.json({ success: true, inserted: 0, message: "No target users found for selected scope." });
  }

  const rows = targetUserIds.map((userId) => ({
    user_id: userId,
    title,
    message,
    type: "custom",
    is_read: false,
    created_at: new Date().toISOString(),
  }));

  const { error: insertError } = await admin.from("notifications").insert(rows);
  if (insertError) {
    return NextResponse.json({ error: insertError.message || "Failed to send notifications." }, { status: 500 });
  }

  await logActivity(
    guard.auth.user_id,
    "NOTIFICATION_SENT",
    `Broadcast notification '${title}' sent to ${rows.length} ${scope.replace("_", " ")}`,
    req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip"),
  );

  return NextResponse.json({ success: true, sent_count: rows.length });
}
