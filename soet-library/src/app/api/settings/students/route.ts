import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

type Course = "BTech" | "MTech";

type StudentInput = {
  roll_no?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
};

async function requireStaff(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
  }

  return { auth, permissions };
}

function getSemesterTypeFromDate(): "odd" | "even" {
  const month = new Date().getMonth() + 1;
  return month >= 8 || month === 1 ? "odd" : "even";
}

function getActiveSemesters(type: "odd" | "even") {
  return type === "odd" ? [1, 3, 5, 7] : [2, 4, 6, 8];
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

function parseSettingValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().toLowerCase();
  return trimmed || null;
}

export async function GET(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const admin = createAdminClient();
  const url = req.nextUrl;

  const branch = url.searchParams.get("branch")?.trim() || "";
  const batch = url.searchParams.get("batch")?.trim() || "";
  const search = url.searchParams.get("search")?.trim() || "";
  const status = url.searchParams.get("status")?.trim() || "active";
  const semesterFilter = url.searchParams.get("semester")?.trim() || "active_only";

  const page = Number(url.searchParams.get("page") || "1");
  const perPage = Number(url.searchParams.get("per_page") || "50");
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  const safePerPage = Number.isFinite(perPage) && perPage > 0 ? Math.min(perPage, 100) : 50;
  const from = (safePage - 1) * safePerPage;
  const to = from + safePerPage - 1;

  const { data: settingRows } = await admin
    .from("app_settings")
    .select("setting_value")
    .eq("setting_key", "semester_period_override")
    .limit(1);

  const settingValue = parseSettingValue(settingRows?.[0]?.setting_value);
  const semesterType = settingValue === "odd" || settingValue === "even" ? settingValue : getSemesterTypeFromDate();
  const activeSemesters = getActiveSemesters(semesterType);

  let query = admin
    .from("students_master")
    .select(
      "id,roll_no,name,email,phone,branch,batch,course,semester,current_year,admission_year,section,is_registered,is_active,registered_user_id,created_at",
      { count: "exact" },
    )
    .order("roll_no", { ascending: true });

  if (branch) query = query.eq("branch", branch);
  if (batch) query = query.eq("batch", batch);

  if (status === "active") query = query.eq("is_active", true);
  if (status === "inactive") query = query.eq("is_active", false);

  if (semesterFilter === "active_only") {
    query = query.in("semester", activeSemesters);
  } else if (semesterFilter && semesterFilter !== "all") {
    const sem = Number(semesterFilter);
    if (Number.isFinite(sem) && sem > 0) {
      query = query.eq("semester", sem);
    }
  }

  if (search) {
    query = query.or(
      `roll_no.ilike.%${search}%,name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`,
    );
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load students." }, { status: 500 });
  }

  const { data: allBranches } = await admin
    .from("students_master")
    .select("branch")
    .not("branch", "is", null)
    .order("branch", { ascending: true });

  const { data: allBatches } = await admin
    .from("batches")
    .select("batch_year")
    .order("batch_year", { ascending: false });

  const { data: allStudentsForStats } = await admin
    .from("students_master")
    .select("id,is_registered,branch,batch")
    .eq("is_active", true);

  const branchSet = new Set<string>();
  for (const row of allBranches ?? []) {
    if (typeof row.branch === "string" && row.branch.trim()) {
      branchSet.add(row.branch.trim());
    }
  }

  const batchSet = new Set<string>();
  for (const row of allBatches ?? []) {
    if (typeof row.batch_year === "string" && row.batch_year.trim()) {
      batchSet.add(row.batch_year.trim());
    }
  }

  const statsRows = allStudentsForStats ?? [];
  const totalStudents = statsRows.length;
  const registered = statsRows.filter((row) => Boolean(row.is_registered)).length;
  const unregistered = Math.max(0, totalStudents - registered);

  return NextResponse.json({
    students: data ?? [],
    pagination: {
      page: safePage,
      per_page: safePerPage,
      total: count ?? 0,
      pages: Math.max(1, Math.ceil((count ?? 0) / safePerPage)),
    },
    filters: {
      active_semesters: activeSemesters,
      semester_type: semesterType,
      branches: Array.from(branchSet).sort((a, b) => a.localeCompare(b)),
      batches: Array.from(batchSet).sort((a, b) => b.localeCompare(a)),
    },
    stats: {
      total_students: totalStudents,
      registered,
      unregistered,
    },
  });
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  let body: {
    batch?: unknown;
    branch?: unknown;
    course?: unknown;
    update_existing?: unknown;
    students?: StudentInput[];
  };

  try {
    body = (await req.json()) as {
      batch?: unknown;
      branch?: unknown;
      course?: unknown;
      update_existing?: unknown;
      students?: StudentInput[];
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const batch = typeof body.batch === "string" ? body.batch.trim() : "";
  const branch = typeof body.branch === "string" ? body.branch.trim() : "";
  const course = normalizeCourse(body.course);
  const updateExisting = body.update_existing === true;
  const students = Array.isArray(body.students) ? body.students : [];

  if (!batch || !branch) {
    return NextResponse.json({ error: "batch and branch are required." }, { status: 400 });
  }

  const admissionYear = Number(batch.split("-")[0]);
  if (!Number.isFinite(admissionYear)) {
    return NextResponse.json({ error: "Invalid batch format. Expected YYYY-YYYY." }, { status: 400 });
  }

  const validRows = students
    .map((row) => {
      const rollNo = typeof row.roll_no === "string" ? row.roll_no.trim().toUpperCase() : "";
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const email = typeof row.email === "string" ? row.email.trim() : "";
      const phone = typeof row.phone === "string" ? row.phone.trim() : "";
      return { rollNo, name, email, phone };
    })
    .filter((row) => row.rollNo && row.name)
    .slice(0, 2000);

  if (validRows.length === 0) {
    return NextResponse.json({ error: "At least one valid student row is required." }, { status: 400 });
  }

  const semester = calculateCurrentSemester(admissionYear, course);
  const currentYear = Math.ceil(semester / 2);

  const admin = createAdminClient();

  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const row of validRows) {
    const baseRecord = {
      roll_no: row.rollNo,
      name: row.name,
      email: row.email || null,
      phone: row.phone || null,
      branch,
      batch,
      course,
      semester,
      current_year: currentYear,
      admission_year: admissionYear,
      is_active: true,
      updated_at: new Date().toISOString(),
    };

    const { data: existing } = await admin
      .from("students_master")
      .select("id")
      .eq("roll_no", row.rollNo)
      .maybeSingle();

    if (existing?.id) {
      if (!updateExisting) {
        skipped += 1;
        continue;
      }

      const { error: updateError } = await admin
        .from("students_master")
        .update(baseRecord)
        .eq("id", existing.id);

      if (updateError) {
        skipped += 1;
      } else {
        updated += 1;
      }
      continue;
    }

    const insertRecord = {
      id: crypto.randomUUID(),
      ...baseRecord,
      is_registered: false,
      registered_user_id: null,
      created_at: new Date().toISOString(),
    };

    const { error: insertError } = await admin.from("students_master").insert(insertRecord);
    if (insertError) {
      skipped += 1;
    } else {
      inserted += 1;
    }
  }

  return NextResponse.json({
    success: true,
    processed: validRows.length,
    inserted,
    updated,
    skipped,
    semester,
    year: currentYear,
    batch,
    branch,
    course,
  });
}
