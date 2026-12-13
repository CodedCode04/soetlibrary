import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

type TransactionWithBook = {
  id: string;
  user_id: string | null;
  book_id: string | null;
  due_date: string | null;
  books: Array<{ title: string | null }> | null;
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

  const admin = createAdminClient();
  const { data: transactions, error } = await admin
    .from("transactions")
    .select("id,user_id,book_id,due_date,books(title)")
    .eq("status", "borrowed");

  if (error) {
    return NextResponse.json({ success: false, error: error.message || "Failed to load transactions." }, { status: 500 });
  }

  const rows = (transactions ?? []) as TransactionWithBook[];
  const now = Date.now();

  let overdueCount = 0;
  let dueSoonCount = 0;

  for (const trans of rows) {
    if (!trans.user_id || !trans.due_date) continue;

    const dueTime = new Date(trans.due_date).getTime();
    if (Number.isNaN(dueTime)) continue;

    const days = Math.floor((dueTime - now) / (24 * 60 * 60 * 1000));
    const today = new Date().toISOString().slice(0, 10);

    const { data: existing } = await admin
      .from("notifications")
      .select("id")
      .eq("user_id", trans.user_id)
      .eq("transaction_id", trans.id)
      .gte("created_at", `${today}T00:00:00`)
      .limit(1);

    if (existing && existing.length > 0) continue;

    const bookTitle = trans.books?.[0]?.title ?? "Unknown";

    if (days < 0) {
      const daysOverdue = Math.abs(days);
      const { error: insertError } = await admin.from("notifications").insert({
        user_id: trans.user_id,
        type: "overdue_reminder",
        title: "Overdue Book Alert",
        message: `Your book '${bookTitle}' is ${daysOverdue} day(s) overdue. Please return it immediately to avoid additional fines.`,
        book_id: trans.book_id,
        transaction_id: trans.id,
        is_read: false,
        is_auto: true,
      });
      if (!insertError) overdueCount += 1;
      continue;
    }

    if (days <= 3) {
      const { error: insertError } = await admin.from("notifications").insert({
        user_id: trans.user_id,
        type: "due_soon_reminder",
        title: "Book Due Soon",
        message: `Reminder: Your book '${bookTitle}' is due in ${days} day(s). Please return it on time.`,
        book_id: trans.book_id,
        transaction_id: trans.id,
        is_read: false,
        is_auto: true,
      });
      if (!insertError) dueSoonCount += 1;
    }
  }

  return NextResponse.json({
    success: true,
    overdue_notifications: overdueCount,
    due_soon_notifications: dueSoonCount,
  });
}
