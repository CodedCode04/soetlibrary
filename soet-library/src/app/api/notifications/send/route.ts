import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

type NotificationType = "overdue_reminder" | "due_soon_reminder" | "custom";

type TransactionWithRelations = {
  id: string;
  user_id: string | null;
  book_id: string | null;
  due_date: string | null;
  status: string | null;
  books: Array<{ title: string | null }> | null;
  users: Array<{ id: string; name: string | null; email: string | null; roll_number: string | null; branch: string | null }> | null;
};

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

  let body: {
    notification_type?: unknown;
    user_ids?: unknown;
    custom_message?: unknown;
    custom_title?: unknown;
  };

  try {
    body = (await req.json()) as {
      notification_type?: unknown;
      user_ids?: unknown;
      custom_message?: unknown;
      custom_title?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const notificationType = body.notification_type as NotificationType;
  const customMessage = typeof body.custom_message === "string" ? body.custom_message.trim() : "";
  const customTitle = typeof body.custom_title === "string" ? body.custom_title.trim() : "Library Notification";

  let userIds = Array.isArray(body.user_ids)
    ? body.user_ids.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean)
    : [];

  if (notificationType !== "overdue_reminder" && notificationType !== "due_soon_reminder" && notificationType !== "custom") {
    return NextResponse.json({ error: "Invalid notification_type." }, { status: 400 });
  }

  const admin = createAdminClient();
  let sentCount = 0;

  if (notificationType === "overdue_reminder") {
    const { data: transactions, error } = await admin
      .from("transactions")
      .select("id,user_id,book_id,due_date,status,books(title),users(id,name,email,roll_number,branch)")
      .eq("status", "borrowed");

    if (error) {
      return NextResponse.json({ error: error.message || "Failed to load transactions." }, { status: 500 });
    }

    const rows = (transactions ?? []) as TransactionWithRelations[];
    const now = Date.now();

    for (const trans of rows) {
      if (!trans.user_id || !trans.due_date) continue;
      const dueTime = new Date(trans.due_date).getTime();
      if (Number.isNaN(dueTime)) continue;

      const daysOverdue = Math.floor((now - dueTime) / (24 * 60 * 60 * 1000));
      if (daysOverdue <= 0) continue;

      if (userIds.length > 0 && !userIds.includes("all_overdue") && !userIds.includes(trans.user_id)) {
        continue;
      }

      const bookTitle = trans.books?.[0]?.title ?? "Unknown";
      const message = customMessage || `OVERDUE REMINDER: Your book '${bookTitle}' is ${daysOverdue} day(s) overdue. Please return it immediately to avoid additional fines.`;

      const { error: insertError } = await admin.from("notifications").insert({
        user_id: trans.user_id,
        type: "overdue_reminder",
        title: "Overdue Book Reminder",
        message,
        is_read: false,
      });

      if (insertError) {
        console.error("Failed to insert overdue notification:", insertError.message);
      } else {
        sentCount += 1;
      }
    }
  }

  if (notificationType === "due_soon_reminder") {
    const { data: transactions, error } = await admin
      .from("transactions")
      .select("id,user_id,book_id,due_date,status,books(title),users(id,name,email,roll_number,branch)")
      .eq("status", "borrowed");

    if (error) {
      return NextResponse.json({ error: error.message || "Failed to load transactions." }, { status: 500 });
    }

    const rows = (transactions ?? []) as TransactionWithRelations[];
    const now = Date.now();

    for (const trans of rows) {
      if (!trans.user_id || !trans.due_date) continue;
      const dueTime = new Date(trans.due_date).getTime();
      if (Number.isNaN(dueTime)) continue;

      const daysRemaining = Math.floor((dueTime - now) / (24 * 60 * 60 * 1000));
      if (daysRemaining <= 0 || daysRemaining > 3) continue;
      // If specific userIds provided, filter; empty means send to all due-soon users
      if (userIds.length > 0 && !userIds.includes(trans.user_id)) continue;

      const bookTitle = trans.books?.[0]?.title ?? "Unknown";
      const message = customMessage || `REMINDER: Your book '${bookTitle}' is due in ${daysRemaining} day(s). Please return it on time to avoid fines.`;

      const { error: insertError } = await admin.from("notifications").insert({
        user_id: trans.user_id,
        type: "due_soon_reminder",
        title: "Book Due Soon",
        message,
        is_read: false,
      });

      if (insertError) {
        console.error("Failed to insert due_soon notification:", insertError.message);
      } else {
        sentCount += 1;
      }
    }
  }

  if (notificationType === "custom") {
    if (!customMessage) {
      return NextResponse.json({ error: "custom_message is required for custom notifications." }, { status: 400 });
    }

    if (userIds.includes("all_students")) {
      const { data: students, error } = await admin
        .from("users")
        .select("id")
        .in("role", ["student", "user"])
        .eq("is_removed", false);

      if (error) {
        return NextResponse.json({ error: error.message || "Failed to load students." }, { status: 500 });
      }

      userIds = (students ?? []).map((item) => item.id);
    }

    for (const userId of userIds) {
      if (!userId || userId === "all_students") continue;
      const { error: insertError } = await admin.from("notifications").insert({
        user_id: userId,
        type: "custom",
        title: customTitle || "Library Notification",
        message: customMessage,
        is_read: false,
      });

      if (insertError) {
        console.error("Failed to insert custom notification for", userId, ":", insertError.message);
      } else {
        sentCount += 1;
      }
    }
  }

  return NextResponse.json({ success: true, sent_count: sentCount });
}
