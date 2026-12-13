import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const selectWithShelf = "id,title,author,category,total_copies,available_copies,shelf_location,is_active";
  const selectWithoutShelf = "id,title,author,category,total_copies,available_copies,is_active";

  let { data: books, error } = await admin
    .from("books")
    .select(selectWithShelf)
    .order("title", { ascending: true });

  if (error) {
    const message = error.message || "";
    const missingShelfLocation = message.includes("shelf_location")
      || message.includes("shelf location")
      || message.includes("schema cache") && message.includes("shelf");
    if (missingShelfLocation) {
      const retry = await admin
        .from("books")
        .select(selectWithoutShelf)
        .order("title", { ascending: true });
      books = (retry.data ?? []).map((row) => ({ ...row, shelf_location: null }));
      error = retry.error;
    }
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const rows = books ?? [];
  const totalBooks = rows.reduce((sum, row) => sum + Number(row.total_copies ?? 0), 0);
  const totalAvailable = rows.reduce((sum, row) => sum + Number(row.available_copies ?? 0), 0);
  const totalIssued = Math.max(0, totalBooks - totalAvailable);

  const subjects = rows.reduce<Record<string, { count: number; available: number }>>((acc, row) => {
    const key = (row.category && row.category.trim()) || "Uncategorized";
    if (!acc[key]) acc[key] = { count: 0, available: 0 };
    acc[key].count += Number(row.total_copies ?? 0);
    acc[key].available += Number(row.available_copies ?? 0);
    return acc;
  }, {});

  return NextResponse.json({
    rows,
    totals: {
      total_books: totalBooks,
      total_available: totalAvailable,
      total_issued: totalIssued,
    },
    subjects,
  });
}
