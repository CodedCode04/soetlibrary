import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const status = req.nextUrl.searchParams.get("status")?.trim() ?? "";
  const studentKey = req.nextUrl.searchParams.get("student_key")?.trim().toLowerCase() ?? "";

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("transactions")
    .select("id,created_at,due_date,status,book:book_id(id,title),user:user_id(id,name,roll_number,student_id)")
    .in("status", ["borrowed", "overdue"])
    .order("due_date", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const rows = (data ?? []) as Array<{
    id: string;
    created_at?: string;
    due_date?: string;
    status?: string;
    book?: { id?: string; title?: string };
    user?: { id?: string; name?: string; roll_number?: string; student_id?: string };
  }>;

  const filtered = rows.filter((item) => {
    const due = item.due_date ? new Date(item.due_date) : null;
    const now = new Date();
    const dueSoonCutoff = new Date();
    dueSoonCutoff.setDate(dueSoonCutoff.getDate() + 3);

    const matchesSearch = q
      ? (item.book?.title ?? "").toLowerCase().includes(q)
        || (item.user?.name ?? "").toLowerCase().includes(q)
        || (item.user?.roll_number ?? "").toLowerCase().includes(q)
        || (item.user?.student_id ?? "").toLowerCase().includes(q)
        || (item.user?.id ?? "").toLowerCase().includes(q)
      : true;

    const matchesStudentKey = studentKey
      ? (item.user?.id ?? "").toLowerCase() === studentKey
        || (item.user?.student_id ?? "").toLowerCase() === studentKey
        || (item.user?.roll_number ?? "").toLowerCase() === studentKey
      : true;

    let matchesStatus = true;
    if (status === "overdue") {
      matchesStatus = due ? due < now : false;
    }
    if (status === "due_soon") {
      matchesStatus = due ? due >= now && due <= dueSoonCutoff : false;
    }

    return matchesSearch && matchesStatus && matchesStudentKey;
  });

  return NextResponse.json({ transactions: filtered });
}
