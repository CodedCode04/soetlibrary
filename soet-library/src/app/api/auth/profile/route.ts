import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("users").select("*").eq("id", auth.user_id).maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ profile: data });
}

export async function PUT(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const admin = createAdminClient();

  const allowed = {
    name: body?.name,
    phone: body?.phone,
    roll_number: body?.roll_number,
    student_id: body?.student_id,
    course: body?.course,
    branch: body?.branch,
    batch: body?.batch,
    current_semester: body?.current_semester,
    current_year: body?.current_year,
    profile_pic: body?.profile_pic,
  };

  const { data, error } = await admin.from("users").update(allowed).eq("id", auth.user_id).select("*").maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true, profile: data });
}
