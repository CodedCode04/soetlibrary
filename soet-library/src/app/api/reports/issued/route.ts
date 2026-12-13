import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type ReportBook = {
  id: string;
  title: string | null;
  author: string | null;
  isbn: string | null;
};

type ReportUser = {
  id: string;
  name: string | null;
  branch: string | null;
  current_semester: string | number | null;
  role: string | null;
};

type TransactionRow = {
  id: string;
  created_at: string | null;
  borrow_date: string | null;
  due_date: string | null;
  status: string | null;
  book_id: string | null;
  user_id: string | null;
  books: ReportBook[] | null;
  users: ReportUser[] | null;
};

type ComputedRow = TransactionRow & {
  daysRemaining: number;
  isOverdue: boolean;
};

function getFirstBook(row: TransactionRow) {
  return row.books?.[0] ?? null;
}

function getFirstUser(row: TransactionRow) {
  return row.users?.[0] ?? null;
}

function parseSemester(value: string | number | null | undefined) {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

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
  const branch = searchParams.get("branch")?.trim() ?? "";
  const year = searchParams.get("year")?.trim() ?? "";
  const statusFilter = searchParams.get("status")?.trim() ?? "";

  const admin = createAdminClient();

  let query = admin
    .from("transactions")
    .select(
      "id,created_at,borrow_date,due_date,status,book_id,user_id,books(id,title,author,isbn),users(id,name,branch,current_semester,role)",
    )
    .eq("status", "borrowed")
    .order("created_at", { ascending: false });

  if (from) query = query.gte("created_at", `${from}T00:00:00`);
  if (to) query = query.lte("created_at", `${to}T23:59:59`);

  const { data: rows, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  let data: TransactionRow[] = (rows ?? []) as TransactionRow[];

  if (branch) {
    data = data.filter((row) => getFirstUser(row)?.branch === branch);
  }
  if (year) {
    data = data.filter((row) => {
      const sem = parseSemester(getFirstUser(row)?.current_semester);
      if (!sem) return false;
      const computedYear = Math.floor((sem + 1) / 2);
      return computedYear.toString() === year;
    });
  }

  const now = Date.now();
  let computedData: ComputedRow[] = data.map((row) => {
    let daysRemaining = 0;
    let isOverdue = false;
    if (row.due_date) {
      const due = new Date(row.due_date).getTime();
      const diff = due - now;
      daysRemaining = Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
      if (diff < 0) {
        isOverdue = true;
        daysRemaining = Math.floor(Math.abs(diff) / (1000 * 3600 * 24));
      }
    }
    return { ...row, daysRemaining, isOverdue };
  });

  if (statusFilter === "overdue") {
    computedData = computedData.filter((row) => row.isOverdue);
  } else if (statusFilter === "due_soon") {
    computedData = computedData.filter((row) => !row.isOverdue && row.daysRemaining <= 3);
  }

  const totalIssued = computedData.length;
  const totalOverdue = computedData.filter((row) => row.isOverdue).length;
  const totalDueSoon = computedData.filter((row) => !row.isOverdue && row.daysRemaining <= 3).length;

  return NextResponse.json({
    rows: computedData.map((row) => ({
      id: row.id,
      created_at: row.created_at,
      borrow_date: row.borrow_date,
      due_date: row.due_date,
      status: row.status,
      book: getFirstBook(row),
      user: getFirstUser(row),
      daysRemaining: row.daysRemaining,
      isOverdue: row.isOverdue,
    })),
    totals: {
      issued: totalIssued,
      overdue: totalOverdue,
      due_soon: totalDueSoon,
    },
  });
}
