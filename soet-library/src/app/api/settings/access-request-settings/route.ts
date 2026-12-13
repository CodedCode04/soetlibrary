import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

const LIBRARIAN_KEY = "show_librarian_request";
const FACULTY_KEY = "show_faculty_request";

type SettingRow = {
  id: string;
  setting_key: string;
  setting_value: string;
  setting_type?: string | null;
};

function parseBoolean(value: string | null | undefined, fallback = false): boolean {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  return normalized === "true" || normalized === "1" || normalized === "yes" || normalized === "on";
}

async function loadToggleState() {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("app_settings")
    .select("id,setting_key,setting_value,setting_type")
    .in("setting_key", [LIBRARIAN_KEY, FACULTY_KEY]);

  if (error) {
    throw new Error(error.message || "Failed to load app settings.");
  }

  const rows = (data ?? []) as SettingRow[];
  const byKey = new Map(rows.map((row) => [row.setting_key, row]));

  return {
    librarian_requests_enabled: parseBoolean(byKey.get(LIBRARIAN_KEY)?.setting_value, true),
    faculty_requests_enabled: parseBoolean(byKey.get(FACULTY_KEY)?.setting_value, true),
  };
}

async function requireAdmin(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const permissions = await resolveApiPermissions(auth);
  if (permissions.role !== "admin") {
    return { error: NextResponse.json({ error: "Forbidden: admin access required." }, { status: 403 }) };
  }

  return { auth };
}

export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  try {
    const settings = await loadToggleState();
    return NextResponse.json(settings);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load access request settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  let body: { librarian_requests_enabled?: unknown; faculty_requests_enabled?: unknown };

  try {
    body = (await req.json()) as { librarian_requests_enabled?: unknown; faculty_requests_enabled?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.librarian_requests_enabled !== "boolean" || typeof body.faculty_requests_enabled !== "boolean") {
    return NextResponse.json({ error: "Both librarian_requests_enabled and faculty_requests_enabled must be boolean values." }, { status: 400 });
  }

  const admin = createAdminClient();
  const updates = [
    { key: LIBRARIAN_KEY, value: body.librarian_requests_enabled },
    { key: FACULTY_KEY, value: body.faculty_requests_enabled },
  ];

  try {
    for (const update of updates) {
      const settingValue = update.value ? "true" : "false";
      const { data: existing, error: existingError } = await admin
        .from("app_settings")
        .select("id")
        .eq("setting_key", update.key)
        .maybeSingle();

      if (existingError) {
        throw new Error(existingError.message || "Failed to check existing app settings.");
      }

      if (existing?.id) {
        const { error: updateError } = await admin
          .from("app_settings")
          .update({
            setting_value: settingValue,
            setting_type: "boolean",
            updated_by: guard.auth.user_id,
          })
          .eq("id", existing.id);

        if (updateError) {
          throw new Error(updateError.message || "Failed to update app setting.");
        }
      } else {
        const { error: insertError } = await admin
          .from("app_settings")
          .insert({
            setting_key: update.key,
            setting_value: settingValue,
            setting_type: "boolean",
            description: `Controls visibility of ${update.key.replace("show_", "").replace("_", " ")} on login page.`,
            updated_by: guard.auth.user_id,
          });

        if (insertError) {
          throw new Error(insertError.message || "Failed to create app setting.");
        }
      }
    }

    const settings = await loadToggleState();
    return NextResponse.json({ success: true, ...settings });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to save access request settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
