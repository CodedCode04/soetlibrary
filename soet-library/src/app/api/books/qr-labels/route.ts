import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { resolveApiPermissions } from "@/lib/auth/api-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

type Body = { ids?: unknown };

export async function POST(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const permissions = await resolveApiPermissions(auth);
  if (!permissions.isStaff) {
    return NextResponse.json({ error: "Forbidden: staff access required." }, { status: 403 });
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const ids = Array.isArray(body.ids) ? body.ids.filter((id) => typeof id === "string" && id) : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "No book IDs provided." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("books")
    .select("id,title,author,total_copies")
    .in("id", ids)
    .order("title", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load books." }, { status: 500 });
  }

  return NextResponse.json({ books: data ?? [] });
}
