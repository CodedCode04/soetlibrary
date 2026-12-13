import { requireStaffUser } from "@/lib/auth/require-staff";
import { supabaseAdmin } from "@/lib/supabase/admin";
import UserActivityClient from "./UserActivityClient";

type PageProps = {
  searchParams: Promise<{ from?: string; to?: string; branch?: string; semester?: string; role?: string }>;
};

export default async function UserActivityReportPage(props: PageProps) {
  await requireStaffUser();
  const searchParams = await props.searchParams;

  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const defaultFromDate = thirtyDaysAgo.toISOString().split("T")[0];
  const defaultToDate = today.toISOString().split("T")[0];

  const from = searchParams.from || defaultFromDate;
  const to = searchParams.to || defaultToDate;
  const branch = searchParams.branch || "";
  const semester = searchParams.semester || "";
  const role = searchParams.role || "";

  let usersQuery = supabaseAdmin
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

  const { data: usersData } = await usersQuery;
  const users = usersData ?? [];
  const userIds = users.map((u) => u.id);

  const { data: txData } = userIds.length
    ? await supabaseAdmin
        .from("transactions")
        .select("user_id,status,due_date,borrow_date,created_at")
        .in("user_id", userIds)
        .gte("borrow_date", `${from}T00:00:00`)
        .lte("borrow_date", `${to}T23:59:59`)
        .limit(10000)
    : { data: [] };

  const now = new Date(`${to}T23:59:59`).getTime();
  const txByUser = new Map<string, Array<{ status: string | null; due_date: string | null }>>();

  for (const tx of txData ?? []) {
    if (!tx.user_id) continue;
    const list = txByUser.get(tx.user_id) ?? [];
    list.push({ status: tx.status, due_date: tx.due_date });
    txByUser.set(tx.user_id, list);
  }

  const userStats = users.map((u) => {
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

  const branches = Array.from(new Set(users.map((u) => u.branch).filter(Boolean))).sort() as string[];

  return (
    <UserActivityClient
      initialStats={userStats}
      initialBranches={branches}
      initialFilters={{
        branch,
        semester,
        role,
        from,
        to,
      }}
    />
  );
}
