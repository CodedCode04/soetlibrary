import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

function yearToSemesters(year: string) {
  if (year === "1") return [1, 2];
  if (year === "2") return [3, 4];
  if (year === "3") return [5, 6];
  if (year === "4") return [7, 8];
  return null;
}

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
  const year = searchParams.get("year")?.trim() ?? "";
  const q = searchParams.get("q")?.trim() ?? "";

  const admin = createAdminClient();
  let query = admin
    .from("users")
    .select("id,name,branch,current_semester,role,roll_number,student_id,is_active,is_removed")
    .in("role", ["user", "student", "faculty", "librarian", "admin"])
    .eq("is_active", true)
    .eq("is_removed", false);

  if (branch) {
    query = query.eq("branch", branch);
  }

  const semesters = yearToSemesters(year);
  if (semesters) {
    query = query.in("current_semester", semesters);
  }

  if (q) {
    query = query.or(`name.ilike.%${q}%,roll_number.ilike.%${q}%,student_id.ilike.%${q}%`);
  }

  const { data, error } = await query.order("name").limit(20);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ students: data ?? [] });
}
