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

  let query = admin
    .from("batches")
    .select("id,batch_year,start_year,end_year,is_active,created_at")
    .order("start_year", { ascending: false });

  if (activeOnly) query = query.eq("is_active", true);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load batches." }, { status: 500 });
  }

  return NextResponse.json({ batches: data ?? [] });
}

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (guard.error) return guard.error;

  let body: { start_year?: unknown };
  try {
    body = (await req.json()) as { start_year?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const startYear = Number(body.start_year);
  if (!Number.isFinite(startYear) || startYear < 2000 || startYear > 2100) {
    return NextResponse.json({ error: "start_year must be a valid year." }, { status: 400 });
  }

  const endYear = startYear + 4;
  const batchYear = `${startYear}-${endYear}`;

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("batches")
    .select("id")
    .eq("batch_year", batchYear)
    .maybeSingle();

  if (existing?.id) {
    return NextResponse.json({ error: "Batch already exists." }, { status: 409 });
  }

  const { data, error } = await admin
    .from("batches")
    .insert({
      id: crypto.randomUUID(),
      batch_year: batchYear,
      start_year: startYear,
      end_year: endYear,
      is_active: true,
    })
    .select("id,batch_year,start_year,end_year,is_active")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to add batch." }, { status: 500 });
  }

  return NextResponse.json({ success: true, batch: data });
}
