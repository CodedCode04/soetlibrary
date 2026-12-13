import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

type TransactionWithRelations = {
  user_id: string | null;
  due_date: string | null;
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

export async function GET(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const admin = createAdminClient();

  const { data: transactions, error: txError } = await admin
    .from("transactions")
    .select("user_id,due_date,books(title),users(id,name,email,roll_number,branch)")
    .eq("status", "borrowed");

  if (txError) {
    return NextResponse.json({ error: txError.message || "Failed to load transactions." }, { status: 500 });
  }

  const rows = (transactions ?? []) as TransactionWithRelations[];
  const now = Date.now();

  const overdueUsers: Array<{ id: string; name: string; email: string; roll_number: string; branch: string; book_title: string; days: number }> = [];
  const dueSoonUsers: Array<{ id: string; name: string; email: string; roll_number: string; branch: string; book_title: string; days: number }> = [];

  for (const row of rows) {
    if (!row.user_id || !row.due_date) continue;
    const dueTime = new Date(row.due_date).getTime();
    if (Number.isNaN(dueTime)) continue;

    const user = row.users?.[0];
    const bookTitle = row.books?.[0]?.title ?? "Unknown";
    if (!user) continue;

    const diffDays = Math.floor((dueTime - now) / (24 * 60 * 60 * 1000));
    const item = {
      id: row.user_id,
      name: user.name ?? "Unknown",
      email: user.email ?? "",
      roll_number: user.roll_number ?? "",
      branch: user.branch ?? "",
      book_title: bookTitle,
      days: Math.abs(diffDays),
    };

    if (diffDays < 0) {
      overdueUsers.push(item);
    } else if (diffDays <= 3) {
      dueSoonUsers.push(item);
    }
  }

  const { data: students, error: studentsError } = await admin
    .from("users")
    .select("id,name,email,roll_number,branch")
    .in("role", ["student", "user"])
    .eq("is_removed", false)
    .order("name", { ascending: true });

  if (studentsError) {
    return NextResponse.json({ error: studentsError.message || "Failed to load students." }, { status: 500 });
  }

  return NextResponse.json({
    overdue_users: overdueUsers,
    due_soon_users: dueSoonUsers,
    all_students: students ?? [],
  });
}
