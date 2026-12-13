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

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("categories")
    .select("id,name,description")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load categories." }, { status: 500 });
  }

  return NextResponse.json({ categories: data ?? [] });
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  let body: { name?: unknown; description?: unknown };
  try {
    body = (await req.json()) as { name?: unknown; description?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";

  if (!name) {
    return NextResponse.json({ error: "name is required." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: existing } = await admin.from("categories").select("id").eq("name", name).maybeSingle();
  if (existing?.id) {
    return NextResponse.json({ error: "Category already exists." }, { status: 409 });
  }

  const { data, error } = await admin
    .from("categories")
    .insert({ id: crypto.randomUUID(), name, description: description || null })
    .select("id,name,description")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to add category." }, { status: 500 });
  }

  return NextResponse.json({ success: true, category: data });
}
