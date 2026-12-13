import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { logActivity, ActivityAction } from "@/lib/activity-logger";

export async function POST(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const bookId = body?.book_id as string | undefined;
  const targetUserId = body?.user_id as string | undefined;

  if (!bookId) {
    return NextResponse.json({ error: "book_id is required" }, { status: 400 });
  }

  if (!targetUserId) {
    return NextResponse.json({ error: "user_id is required" }, { status: 400 });
  }

  const userId = targetUserId;

  const { data: book, error: bookError } = await admin
    .from("books")
    .select("id,title,available_copies,total_copies")
    .eq("id", bookId)
    .maybeSingle();

  if (bookError || !book) {
    return NextResponse.json({ error: bookError?.message || "Book not found" }, { status: 404 });
  }

  // Also cross-check: count current LIVE active borrows for this book to detect desync
  const { count: liveActiveBorrows } = await admin
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("book_id", bookId)
    .in("status", ["borrowed", "overdue"]);

  const liveAvailable = Math.max(0, Number(book.total_copies ?? 1) - Number(liveActiveBorrows ?? 0));

  if (liveAvailable <= 0) {
    return NextResponse.json({ error: "Book is not available for borrowing (all copies are currently issued)." }, { status: 400 });
  }

  const { data: activeBorrows } = await admin
    .from("transactions")
    .select("id")
    .eq("user_id", userId)
    .in("status", ["borrowed", "overdue"]);

  // Fetch the target user's role to determine their borrowing limit
  const { data: targetUser } = await admin
    .from("users")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  // Define limits by role here (You can easily edit these numbers!)
  let maxBooks = 2; // Default limit for "student" and "user"
  if (targetUser?.role === "faculty") {
    maxBooks = 5; // Faculty limit
  } else if (targetUser?.role === "librarian" || targetUser?.role === "admin") {
    maxBooks = 10; // Admin/Librarian limit
  }

  const currentBorrows = (activeBorrows ?? []).length;

  if (currentBorrows >= maxBooks) {
    const overrideLimit = body?.override_limit === true;
    if (overrideLimit && (permissions.role === "admin" || permissions.role === "librarian")) {
      // Limit bypassed by admin/librarian, BUT absolute max is 3 for students!
      if (currentBorrows >= 3 && targetUser?.role === "student") {
        return NextResponse.json({ error: `Even with librarian override, a student cannot borrow more than 3 books.` }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: `User has reached maximum loan limit (${maxBooks} books).` }, { status: 400 });
    }
  }

  const now = new Date();
  const dueDate = new Date(now);
  dueDate.setDate(dueDate.getDate() + Number(body?.duration_days ?? 14));

  const { data, error } = await admin
    .from("transactions")
    .insert({
      user_id: userId,
      book_id: bookId,
      status: "borrowed",
      borrow_date: now.toISOString(),
      due_date: dueDate.toISOString(),
    })
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // ── Recalculate available_copies from LIVE transactions (prevents counter drift) ──
  const { count: nowActiveCount } = await admin
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("book_id", bookId)
    .in("status", ["borrowed", "overdue"]);

  const totalCopies = Number(book.total_copies ?? 1);
  const correctedAvailable = Math.max(0, totalCopies - Number(nowActiveCount ?? 0));
  await admin.from("books").update({ available_copies: correctedAvailable }).eq("id", bookId);
  // ────────────────────────────────────────────────────────────────────────────

  const dueDateText = data?.due_date ? new Date(data.due_date).toISOString().slice(0, 10) : "N/A";
  await admin.from("notifications").insert({
    user_id: userId,
    type: "book_issued",
    title: "Book Issued",
    message: `You have borrowed '${book.title}'. Due date: ${dueDateText}. Please return it on time to avoid fines.`,
    book_id: bookId,
    transaction_id: data?.id,
    is_read: false,
  });

  // Log to activity_logs
  await logActivity(
    auth.user_id,
    ActivityAction.BOOK_ISSUED,
    `Issued '${book.title}' to user ${userId}. Due: ${dueDateText}`,
    req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip"),
  );

  return NextResponse.json({ success: true, transaction: data });
}
