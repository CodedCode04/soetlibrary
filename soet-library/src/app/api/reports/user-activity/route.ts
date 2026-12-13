import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type UserRow = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  roll_number: string | null;
  branch: string | null;
  current_semester: number | null;
  role: string | null;
  is_active: boolean | null;
};

type TransactionRow = {
  user_id: string | null;
  status: string | null;
  due_date: string | null;
  borrow_date: string | null;
  created_at: string | null;
};

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const branch = searchParams.get("branch")?.trim() ?? "";
  const semester = searchParams.get("semester")?.trim() ?? "";
  const role = searchParams.get("role")?.trim() ?? "";
  const from = searchParams.get("from")?.trim() ?? "";
  const to = searchParams.get("to")?.trim() ?? "";

  const admin = createAdminClient();

  let usersQuery = admin
    .from("users")
    .select("id,name,email,phone,roll_number,branch,current_semester,role,is_active")
    .eq("is_removed", false)
    .order("name", { ascending: true })
    .limit(1000);

  if (branch) usersQuery = usersQuery.eq("branch", branch);
  if (semester) usersQuery = usersQuery.eq("current_semester", Number(semester));
  if (role) {
    if (role === "student") {
      usersQuery = usersQuery.in("role", ["student", "user"]);
    } else {
      usersQuery = usersQuery.eq("role", role);
    }
  }

  const { data: usersData, error: usersError } = await usersQuery;
  if (usersError) {
    return NextResponse.json({ error: usersError.message }, { status: 400 });
  }

  const users = (usersData ?? []) as UserRow[];
  const userIds = users.map((u) => u.id);

  if (userIds.length === 0) {
    return NextResponse.json({ user_stats: [], branches: [], semesters: [1, 2, 3, 4, 5, 6, 7, 8] });
  }

  let txQuery = admin
    .from("transactions")
    .select("user_id,status,due_date,borrow_date,created_at")
    .in("user_id", userIds)
    .limit(10000);

  if (from) {
    txQuery = txQuery.gte("borrow_date", `${from}T00:00:00`);
  }
  if (to) {
    txQuery = txQuery.lte("borrow_date", `${to}T23:59:59`);
  }

  const { data: txData, error: txError } = await txQuery;
  if (txError) {
    return NextResponse.json({ error: txError.message }, { status: 400 });
  }

  const transactions = (txData ?? []) as TransactionRow[];
  const now = Date.now();

  const txByUser = new Map<string, TransactionRow[]>();
  for (const tx of transactions) {
    if (!tx.user_id) continue;
    const list = txByUser.get(tx.user_id) ?? [];
    list.push(tx);
    txByUser.set(tx.user_id, list);
  }

  const user_stats = users.map((u) => {
    const txList = txByUser.get(u.id) ?? [];
    const total_borrowed = txList.length;
    const currently_borrowed = txList.filter((t) => t.status === "borrowed" || t.status === "overdue").length;
    const overdue = txList.filter((t) => {
      if (t.status === "overdue") return true;
      if (t.status !== "borrowed") return false;
      if (!t.due_date) return false;
      return new Date(t.due_date).getTime() < now;
    }).length;

    return {
      user: u,
      total_borrowed,
      currently_borrowed,
      overdue,
    };
  });

  const branches = Array.from(new Set(users.map((u) => u.branch).filter(Boolean))).sort();

  return NextResponse.json({
    user_stats,
    branches,
    semesters: [1, 2, 3, 4, 5, 6, 7, 8],
  });
}
