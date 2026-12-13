import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const LIBRARIAN_KEY = "show_librarian_request";
const FACULTY_KEY = "show_faculty_request";

function parseBoolean(value: string | null | undefined, fallback = false): boolean {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
}

export async function GET() {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("app_settings")
    .select("setting_key,setting_value")
    .in("setting_key", [LIBRARIAN_KEY, FACULTY_KEY]);

  if (error) {
    return NextResponse.json({
      librarian_requests_enabled: true,
      faculty_requests_enabled: true,
    });
  }

  const rows = data ?? [];
  const librarian = rows.find((row) => row.setting_key === LIBRARIAN_KEY);
  const faculty = rows.find((row) => row.setting_key === FACULTY_KEY);

  return NextResponse.json({
    librarian_requests_enabled: parseBoolean(librarian?.setting_value, true),
    faculty_requests_enabled: parseBoolean(faculty?.setting_value, true),
  });
}
