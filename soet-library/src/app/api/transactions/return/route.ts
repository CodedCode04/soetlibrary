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

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const transactionId = body?.transaction_id as string | undefined;
  // remarks column may not exist in schema — we only use it if it does
  if (!transactionId) {
    return NextResponse.json({ error: "transaction_id is required" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: tx, error: txError } = await admin
    .from("transactions")
    .select("id,user_id,book_id,status,books(title)")
    .eq("id", transactionId)
    .maybeSingle();

  if (txError || !tx) {
    return NextResponse.json({ error: txError?.message || "Transaction not found" }, { status: 404 });
  }

  if (tx.status !== "borrowed" && tx.status !== "overdue") {
    return NextResponse.json({ error: "Transaction is not active." }, { status: 400 });
  }

  // Update without 'remarks' column (it may not exist in the DB schema)
  const { data, error } = await admin
    .from("transactions")
    .update({ status: "returned", return_date: new Date().toISOString() })
    .eq("id", transactionId)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // ── Recalculate available_copies from LIVE transaction data ──────────────────
  // This is the ONLY reliable way — simple +1 drifts when old data is bad.
  if (tx.book_id) {
    const { data: bookData } = await admin
      .from("books")
      .select("total_copies")
      .eq("id", tx.book_id)
      .maybeSingle();

    const { count: activeCount } = await admin
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("book_id", tx.book_id)
      .in("status", ["borrowed", "overdue"]);

    const totalCopies = Number(bookData?.total_copies ?? 1);
    const borrowedCount = Number(activeCount ?? 0);
    const correctedAvailable = Math.max(0, totalCopies - borrowedCount);

    await admin
      .from("books")
      .update({ available_copies: correctedAvailable })
      .eq("id", tx.book_id);
  }
  // ─────────────────────────────────────────────────────────────────────────────

  await admin.from("notifications").insert({
    user_id: tx.user_id,
    type: "book_returned",
    title: "Book Returned",
    message: `Thank you for returning '${(tx.books as unknown as { title: string } | null)?.title ?? "the book"}'. We hope you enjoyed reading it!`,
    book_id: tx.book_id,
    transaction_id: tx.id,
    is_read: false,
  });

  await logActivity(
    auth.user_id,
    ActivityAction.BOOK_RETURNED,
    `Returned '${(tx.books as unknown as { title: string } | null)?.title ?? "book"}' from user ${tx.user_id ?? "unknown"}`,
    req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip"),
  );

  return NextResponse.json({ success: true, transaction: data });
}
