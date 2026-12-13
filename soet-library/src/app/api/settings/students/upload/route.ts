import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import * as XLSX from "xlsx";

type Course = "BTech" | "MTech";

type ParsedStudent = {
  roll_no: string;
  name: string;
  email: string;
  phone: string;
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

function normalizeCourse(value: string | null): Course {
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

function normalizeRows(rows: Array<Record<string, unknown>>): ParsedStudent[] {
  const normalized: ParsedStudent[] = [];

  for (const row of rows) {
    const rollCandidate = String(row.roll_no ?? row.rollNo ?? row.roll ?? row["Roll No"] ?? row["ROLL NO"] ?? "").trim();
    const nameCandidate = String(row.name ?? row["Name"] ?? row["NAME"] ?? "").trim();
    const emailCandidate = String(row.email ?? row["Email"] ?? row["EMAIL"] ?? row.email_optional ?? row["email_optional"] ?? row["email (optional)"] ?? "").trim();
    const phoneCandidate = String(row.phone ?? row["Phone"] ?? row.mobile ?? row["Mobile"] ?? row.phone_optional ?? row["phone_optional"] ?? row["phone (optional)"] ?? "").trim();

    if (!rollCandidate || !nameCandidate) continue;

    normalized.push({
      roll_no: rollCandidate.toUpperCase(),
      name: nameCandidate,
      email: emailCandidate,
      phone: phoneCandidate,
    });
  }

  return normalized;
}

function parseCsv(text: string): ParsedStudent[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return [];

  const header = lines[0].split(",").map((item) => item.trim().toLowerCase());
  const rollIndex = header.findIndex((item) => item.includes("roll"));
  const nameIndex = header.findIndex((item) => item.includes("name"));
  const emailIndex = header.findIndex((item) => item.includes("email"));
  const phoneIndex = header.findIndex((item) => item.includes("phone") || item.includes("mobile"));

  const rows: ParsedStudent[] = [];

  for (const line of lines.slice(1)) {
    const cells = line.split(",").map((item) => item.trim());
    const rollNo = (rollIndex >= 0 ? cells[rollIndex] : cells[0]) || "";
    const name = (nameIndex >= 0 ? cells[nameIndex] : cells[1]) || "";
    if (!rollNo || !name) continue;

    rows.push({
      roll_no: rollNo.toUpperCase(),
      name,
      email: (emailIndex >= 0 ? cells[emailIndex] : cells[2]) || "",
      phone: (phoneIndex >= 0 ? cells[phoneIndex] : cells[3]) || "",
    });
  }

  return rows;
}

async function parsePdf(buffer: Buffer): Promise<ParsedStudent[]> {
  const parserModule = (await import("pdf-parse")) as unknown as {
    default?: (input: Buffer) => Promise<{ text?: string }>;
  };

  const parser = parserModule.default;
  if (!parser) return [];

  const parsed = await parser(buffer);
  const text = parsed.text ?? "";
  if (!text.trim()) return [];

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows: ParsedStudent[] = [];
  const pattern = /^([A-Za-z0-9\-\/]+)\s+(.+)$/;

  for (const line of lines) {
    const match = line.match(pattern);
    if (!match) continue;

    const rollNo = match[1]?.trim().toUpperCase();
    let rest = match[2]?.trim() ?? "";
    if (!rollNo || !rest) continue;

    if (/roll|name|student|serial|s\.?\s*no/i.test(rollNo)) continue;

    let email = "";
    let phone = "";

    const emailMatch = rest.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    if (emailMatch) {
      email = emailMatch[0];
      rest = rest.replace(emailMatch[0], "").trim();
    }

    const phoneMatch = rest.match(/\b\d{10}\b/);
    if (phoneMatch) {
      phone = phoneMatch[0];
      rest = rest.replace(phoneMatch[0], "").trim();
    }

    const name = rest.replace(/\s{2,}/g, " ").trim();
    if (!name || name.length < 2) continue;

    rows.push({ roll_no: rollNo, name, email, phone });
  }

  return rows;
}

// ─── Batch insert/update helper ─────────────────────────────────────────────
// Processes students in chunks to avoid payload limits while still being
// dramatically faster than N+1 sequential queries.
async function batchProcessStudents(
  admin: ReturnType<typeof createAdminClient>,
  parsedStudents: ParsedStudent[],
  { batch, branch, course, semester, currentYear, admissionYear, updateExisting }: {
    batch: string; branch: string; course: Course;
    semester: number; currentYear: number; admissionYear: number;
    updateExisting: boolean;
  },
): Promise<{ inserted: number; updated: number; skipped: number }> {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  const QUERY_CHUNK = 200; // Max roll_nos per IN query

  // Step 1: Fetch ALL existing roll numbers in one query (chunked for large lists)
  const allRollNos = parsedStudents.map((s) => s.roll_no);
  const existingRollNos = new Set<string>();

  for (let i = 0; i < allRollNos.length; i += QUERY_CHUNK) {
    const chunk = allRollNos.slice(i, i + QUERY_CHUNK);
    const { data } = await admin
      .from("students_master")
      .select("roll_no")
      .in("roll_no", chunk);

    for (const row of data ?? []) {
      existingRollNos.add(row.roll_no as string);
    }
  }

  // Step 2: Separate into new vs existing
  const newStudents = parsedStudents.filter((s) => !existingRollNos.has(s.roll_no));
  const existingStudents = parsedStudents.filter((s) => existingRollNos.has(s.roll_no));

  const now = new Date().toISOString();
  const INSERT_CHUNK = 50; // Supabase insert chunk size

  // Step 3: Batch insert new students
  for (let i = 0; i < newStudents.length; i += INSERT_CHUNK) {
    const chunk = newStudents.slice(i, i + INSERT_CHUNK);
    const records = chunk.map((s) => ({
      id: crypto.randomUUID(),
      roll_no: s.roll_no,
      name: s.name,
      email: s.email || null,
      phone: s.phone || null,
      branch,
      batch,
      course,
      semester,
      current_year: currentYear,
      admission_year: admissionYear,
      is_active: true,
      is_registered: false,
      registered_user_id: null,
      created_at: now,
      updated_at: now,
    }));

    const { error } = await admin.from("students_master").insert(records);
    if (error) {
      console.error("Batch insert error:", error.message);
      skipped += chunk.length;
    } else {
      inserted += chunk.length;
    }
  }

  // Step 4: Handle existing students
  if (existingStudents.length > 0) {
    if (!updateExisting) {
      // Skip all existing - this is the "resume" behaviour
      skipped += existingStudents.length;
    } else {
      // Batch update existing students
      for (let i = 0; i < existingStudents.length; i += INSERT_CHUNK) {
        const chunk = existingStudents.slice(i, i + INSERT_CHUNK);
        const updatePromises = chunk.map((s) =>
          admin
            .from("students_master")
            .update({
              name: s.name,
              email: s.email || null,
              phone: s.phone || null,
              branch,
              batch,
              course,
              semester,
              current_year: currentYear,
              admission_year: admissionYear,
              is_active: true,
              updated_at: now,
            })
            .eq("roll_no", s.roll_no),
        );
        const results = await Promise.all(updatePromises);
        for (const { error } of results) {
          if (error) {
            console.error("Update error:", error.message);
            skipped += 1;
          } else {
            updated += 1;
          }
        }
      }
    }
  }

  return { inserted, updated, skipped };
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const formData = await req.formData();
  const file = formData.get("student_file");
  const batch = String(formData.get("batch") ?? "").trim();
  const branch = String(formData.get("branch") ?? "").trim();
  const course = normalizeCourse(String(formData.get("course") ?? "BTech"));
  const updateExisting = String(formData.get("update_existing") ?? "0") === "1";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "student_file is required." }, { status: 400 });
  }

  if (!batch || !branch) {
    return NextResponse.json({ error: "batch and branch are required." }, { status: 400 });
  }

  const admissionYear = Number(batch.split("-")[0]);
  if (!Number.isFinite(admissionYear)) {
    return NextResponse.json({ error: "Invalid batch format. Expected YYYY-YYYY." }, { status: 400 });
  }

  const filename = file.name.toLowerCase();
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let parsedStudents: ParsedStudent[] = [];

  if (filename.endsWith(".csv")) {
    parsedStudents = parseCsv(buffer.toString("utf-8"));
  } else if (filename.endsWith(".xlsx") || filename.endsWith(".xls")) {
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    const firstSheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: "" });
    parsedStudents = normalizeRows(rows);
  } else if (filename.endsWith(".pdf")) {
    parsedStudents = await parsePdf(buffer);
  } else {
    return NextResponse.json({ error: "Unsupported file format. Use csv, xls, xlsx, or pdf." }, { status: 400 });
  }

  if (parsedStudents.length === 0) {
    return NextResponse.json({ error: "No valid student rows found in file." }, { status: 400 });
  }

  const semester = calculateCurrentSemester(admissionYear, course);
  const currentYear = Math.ceil(semester / 2);
  const admin = createAdminClient();

  // ── Batch process (2–3 DB calls total instead of 2×N calls) ──────────────
  const { inserted, updated, skipped } = await batchProcessStudents(admin, parsedStudents.slice(0, 5000), {
    batch, branch, course, semester, currentYear, admissionYear, updateExisting,
  });

  return NextResponse.json({
    success: true,
    processed: parsedStudents.length,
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
