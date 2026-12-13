import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";

async function requireStaff(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return { error: NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 }) };
  }

  return { auth };
}

export async function GET(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  const activeOnly = req.nextUrl.searchParams.get("active") === "1";
  const admin = createAdminClient();

  let query = admin.from("branches").select("id,code,name,is_active,created_at").order("code", { ascending: true });
  if (activeOnly) query = query.eq("is_active", true);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load branches." }, { status: 500 });
  }

  return NextResponse.json({ branches: data ?? [] });
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  let body: { code?: unknown; name?: unknown };
  try {
    body = (await req.json()) as { code?: unknown; name?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (!code || !name) {
    return NextResponse.json({ error: "code and name are required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existing } = await admin.from("branches").select("id").eq("code", code).maybeSingle();
  if (existing?.id) {
    return NextResponse.json({ error: "Branch code already exists." }, { status: 409 });
  }

  const { data, error } = await admin
    .from("branches")
    .insert({
      id: crypto.randomUUID(),
      code,
      name,
      is_active: true,
    })
    .select("id,code,name,is_active")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to add branch." }, { status: 500 });
  }

  return NextResponse.json({ success: true, branch: data });
}
