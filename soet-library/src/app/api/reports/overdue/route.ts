import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type OverdueRow = {
  id: string;
  created_at: string | null;
  borrow_date: string | null;
  due_date: string | null;
  status: string | null;
  books: Array<{ title: string | null; author: string | null; isbn: string | null }> | null;
  users: Array<{
    name: string | null;
    roll_number: string | null;
    branch: string | null;
    current_semester: string | number | null;
    email: string | null;
    phone: string | null;
    role: string | null;
  }> | null;
};

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from")?.trim() ?? "";
  const to = searchParams.get("to")?.trim() ?? "";

  const admin = createAdminClient();

  let query = admin
    .from("transactions")
    .select(
      "id,created_at,borrow_date,due_date,status,books(id,title,author,isbn),users(id,name,roll_number,branch,current_semester,email,phone,role)",
    )
    .in("status", ["borrowed", "overdue"])
    .order("due_date", { ascending: true });

  if (from) query = query.gte("due_date", `${from}T00:00:00`);
  if (to) query = query.lte("due_date", `${to}T23:59:59`);

  const { data: rows, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const now = Date.now();
  const finePerDay = 1;

  const data = ((rows ?? []) as OverdueRow[])
    .map((row) => {
      const due = row.due_date ? new Date(row.due_date).getTime() : Number.NaN;
      const daysOverdue = Number.isNaN(due) ? 0 : Math.max(0, Math.floor((now - due) / (24 * 60 * 60 * 1000)));
      return {
        id: row.id,
        created_at: row.created_at,
        borrow_date: row.borrow_date,
        due_date: row.due_date,
        status: row.status,
        book: row.books?.[0] ?? null,
        user: row.users?.[0] ?? null,
        daysOverdue,
        calculatedFine: daysOverdue * finePerDay,
      };
    })
    .filter((row) => row.daysOverdue > 0);

  const totalFine = data.reduce((sum, row) => sum + row.calculatedFine, 0);

  return NextResponse.json({
    rows: data,
    totals: {
      total_overdue: data.length,
      total_fine: totalFine,
    },
    fine_per_day: finePerDay,
  });
}
