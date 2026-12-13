import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

/**
 * POST /api/books/sync-availability
 * Admin/Librarian only — recalculates available_copies for ALL books
 * based on the actual count of active transactions.
 * 
 * This is a one-time fix for data that was corrupted by the old +1/-1 counter logic.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 });
  }

  // Fetch all active books
  const { data: books, error: booksError } = await admin
    .from("books")
    .select("id,total_copies,available_copies")
    .eq("is_active", true);

  if (booksError) {
    return NextResponse.json({ error: booksError.message }, { status: 500 });
  }

  const results: Array<{ id: string; old: number; new: number; fixed: boolean }> = [];

  for (const book of books ?? []) {
    // Count how many copies are currently borrowed/overdue
    const { count: activeCount } = await admin
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("book_id", book.id)
      .in("status", ["borrowed", "overdue"]);

    const totalCopies = Number(book.total_copies ?? 1);
    const borrowedCount = Number(activeCount ?? 0);
    const correctAvailable = Math.max(0, totalCopies - borrowedCount);
    const currentAvailable = Number(book.available_copies ?? 0);

    if (correctAvailable !== currentAvailable) {
      await admin
        .from("books")
        .update({ available_copies: correctAvailable })
        .eq("id", book.id);

      results.push({ id: book.id, old: currentAvailable, new: correctAvailable, fixed: true });
    } else {
      results.push({ id: book.id, old: currentAvailable, new: correctAvailable, fixed: false });
    }
  }

  const fixed = results.filter((r) => r.fixed).length;
  return NextResponse.json({
    success: true,
    message: `Synced ${books?.length ?? 0} books. Fixed ${fixed} with incorrect counts.`,
    fixed,
    total: books?.length ?? 0,
    results,
  });
}
