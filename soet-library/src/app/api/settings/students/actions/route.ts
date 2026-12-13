import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

type Course = "BTech" | "MTech";

type ActionType =
  | "update_semesters"
  | "switch_semester"
  | "clear_students"
  | "mark_passed"
  | "change_semester_period";

async function requireStaff(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
  }

  return { auth, permissions };
}

function normalizeCourse(value: unknown): Course {
  return value === "MTech" ? "MTech" : "BTech";
}

function calculateCurrentSemester(admissionYear: number, course: Course): number {
  const now = new Date();
  const currentYear = now.getFullYear();
  const month = now.getMonth() + 1;
  const odd = month >= 8 || month === 1;

  let yearsSinceAdmission: number;
  if (odd) {
    yearsSinceAdmission = month === 1 ? currentYear - 1 - admissionYear : currentYear - admissionYear;
  } else {
    yearsSinceAdmission = currentYear - admissionYear;
  }

  let semester = odd ? yearsSinceAdmission * 2 + 1 : yearsSinceAdmission * 2;
  const maxSemester = course === "MTech" ? 4 : 8;
  semester = Math.max(1, Math.min(semester, maxSemester));
  return semester;
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  let body: {
    action?: unknown;
    confirm?: unknown;
    batch_year?: unknown;
    period?: unknown;
    branch?: unknown;
    batch?: unknown;
  };

  try {
    body = (await req.json()) as {
      action?: unknown;
      confirm?: unknown;
      batch_year?: unknown;
      period?: unknown;
      branch?: unknown;
      batch?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const action = body.action as ActionType;
  const admin = createAdminClient();

  if (action === "update_semesters") {
    const { data: students, error } = await admin
      .from("students_master")
      .select("id,admission_year,course,semester")
      .eq("is_active", true);

    if (error) {
      return NextResponse.json({ error: error.message || "Failed to load students." }, { status: 500 });
    }

    let updated = 0;
    for (const student of students ?? []) {
      const admissionYear = Number(student.admission_year);
      if (!Number.isFinite(admissionYear)) continue;

      const course = normalizeCourse(student.course);
      const newSemester = calculateCurrentSemester(admissionYear, course);
      const newYear = Math.ceil(newSemester / 2);

      if (newSemester !== student.semester) {
        const { error: updateError } = await admin
          .from("students_master")
          .update({
            semester: newSemester,
            current_year: newYear,
            updated_at: new Date().toISOString(),
          })
          .eq("id", student.id);

        if (!updateError) updated += 1;
      }
    }

    return NextResponse.json({ success: true, updated, total: (students ?? []).length });
  }

  if (action === "switch_semester") {
    if (body.confirm !== "SWITCH") {
      return NextResponse.json({ error: "Please type SWITCH to confirm." }, { status: 400 });
    }

    const { data: students, error } = await admin
      .from("students_master")
      .select("id,semester,course")
      .eq("is_active", true);

    if (error) {
      return NextResponse.json({ error: error.message || "Failed to load students." }, { status: 500 });
    }

    let studentsUpdated = 0;
    let graduated = 0;

    for (const student of students ?? []) {
      const course = normalizeCourse(student.course);
      const maxSemester = course === "MTech" ? 4 : 8;
      const currentSemester = Number(student.semester || 1);

      if (currentSemester >= maxSemester) {
        graduated += 1;
        continue;
      }

      const newSemester = currentSemester + 1;
      const newYear = Math.ceil(newSemester / 2);

      const { error: updateError } = await admin
        .from("students_master")
        .update({
          semester: newSemester,
          current_year: newYear,
          updated_at: new Date().toISOString(),
        })
        .eq("id", student.id);

      if (!updateError) studentsUpdated += 1;
    }

    const { data: users } = await admin
      .from("users")
      .select("id,current_semester,course")
      .eq("role", "student");

    let usersUpdated = 0;
    for (const user of users ?? []) {
      const course = normalizeCourse(user.course);
      const maxSemester = course === "MTech" ? 4 : 8;
      const currentSemester = Number(user.current_semester || 1);
      if (currentSemester >= maxSemester) continue;

      const { error: updateError } = await admin
        .from("users")
        .update({ current_semester: currentSemester + 1 })
        .eq("id", user.id);

      if (!updateError) usersUpdated += 1;
    }

    return NextResponse.json({
      success: true,
      students_updated: studentsUpdated,
      users_updated: usersUpdated,
      graduated,
      total: (students ?? []).length,
    });
  }

  if (action === "clear_students") {
    if (guard.permissions.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: admin access required." }, { status: 403 });
    }

    if (body.confirm !== "DELETE ALL") {
      return NextResponse.json({ error: "Please type DELETE ALL to confirm." }, { status: 400 });
    }

    // Optional filters — if provided, only delete matching students
    const filterBranch = typeof body.branch === "string" ? body.branch.trim() : "";
    const filterBatch  = typeof body.batch  === "string" ? body.batch.trim()  : "";

    let query = admin.from("students_master").delete();

    if (filterBranch && filterBatch) {
      // Delete only the filtered subset
      query = (query as unknown as typeof query)
        .eq("branch", filterBranch)
        .eq("batch",  filterBatch) as unknown as typeof query;
    } else if (filterBranch) {
      query = (query as unknown as typeof query).eq("branch", filterBranch) as unknown as typeof query;
    } else if (filterBatch) {
      query = (query as unknown as typeof query).eq("batch", filterBatch) as unknown as typeof query;
    } else {
      // No filter = delete ALL (requires the wildcard workaround)
      query = (query as unknown as typeof query).neq("id", "none") as unknown as typeof query;
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message || "Failed to clear students." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  }

  if (action === "mark_passed") {
    if (body.confirm !== "MARK INACTIVE") {
      return NextResponse.json({ error: "Please type MARK INACTIVE to confirm." }, { status: 400 });
    }

    const batchYear = typeof body.batch_year === "string" ? body.batch_year.trim() : "";

    if (batchYear) {
      const { data, error } = await admin
        .from("students_master")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("batch", batchYear)
        .eq("is_active", true)
        .select("id");

      if (error) {
        return NextResponse.json({ error: error.message || "Failed to mark selected batch inactive." }, { status: 500 });
      }

      return NextResponse.json({ success: true, total_marked: (data ?? []).length, batches: [batchYear] });
    }

    const currentYear = new Date().getFullYear();
    const { data: batches, error: batchesError } = await admin
      .from("batches")
      .select("batch_year,end_year");

    if (batchesError) {
      return NextResponse.json({ error: batchesError.message || "Failed to load batches." }, { status: 500 });
    }

    let totalMarked = 0;
    const batchNames: string[] = [];

    for (const row of batches ?? []) {
      const endYear = Number(row.end_year || 0);
      const batchName = typeof row.batch_year === "string" ? row.batch_year : "";
      if (!batchName || !endYear || endYear > currentYear) continue;

      const { data, error } = await admin
        .from("students_master")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("batch", batchName)
        .eq("is_active", true)
        .select("id");

      if (error) continue;
      const count = (data ?? []).length;
      if (count > 0) {
        totalMarked += count;
        batchNames.push(batchName);
      }
    }

    return NextResponse.json({ success: true, total_marked: totalMarked, batches: batchNames });
  }

  if (action === "change_semester_period") {
    const period = typeof body.period === "string" ? body.period.trim().toLowerCase() : "auto";
    if (period !== "auto" && period !== "odd" && period !== "even") {
      return NextResponse.json({ error: "Invalid period. Use auto, odd, or even." }, { status: 400 });
    }

    const value = period === "auto" ? "auto" : period;
    const { data: existing } = await admin
      .from("app_settings")
      .select("id")
      .eq("setting_key", "semester_period_override")
      .maybeSingle();

    if (existing?.id) {
      const { error } = await admin
        .from("app_settings")
        .update({
          setting_value: value,
          setting_type: "string",
          updated_at: new Date().toISOString(),
          updated_by: guard.auth.user_id,
        })
        .eq("id", existing.id);

      if (error) {
        return NextResponse.json({ error: error.message || "Failed to update semester period." }, { status: 500 });
      }
    } else {
      const { error } = await admin.from("app_settings").insert({
        setting_key: "semester_period_override",
        setting_value: value,
        setting_type: "string",
        description: "Manual semester period override: auto, odd or even",
        updated_by: guard.auth.user_id,
      });

      if (error) {
        return NextResponse.json({ error: error.message || "Failed to create semester period setting." }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true, period: value });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
