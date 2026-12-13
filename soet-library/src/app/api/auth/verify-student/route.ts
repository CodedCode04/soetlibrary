import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/api-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  const auth = await verifyToken(req);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { roll_number, name } = await req.json();

    if (!roll_number || !name) {
      return NextResponse.json({ error: "Roll number and name are required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const normalizedRoll = String(roll_number).trim();

    const { data: student, error } = await admin
      .from("students_master")
      .select("id, name, is_registered")
      .ilike("roll_no", normalizedRoll)
      .maybeSingle();

    if (error || !student) {
      return NextResponse.json({ error: "Verification Failed: Roll number not found in college database." }, { status: 404 });
    }

    // Normalize names by converting to lower case and removing spaces for lenient matching
    const normalize = (str: string) => str.toLowerCase().replace(/\s+/g, "");
    
    if (normalize(student.name) !== normalize(name)) {
      return NextResponse.json({ error: "Verification Failed: Name does not match the college database for this roll number." }, { status: 400 });
    }

    const { data: existingUser, error: existingUserError } = await admin
      .from("users")
      .select("id,is_removed,is_active")
      .eq("roll_number", normalizedRoll)
      .maybeSingle();

    if (existingUserError) {
      return NextResponse.json({ error: existingUserError.message || "Failed to validate roll number." }, { status: 500 });
    }

    if (existingUser && existingUser.id !== auth.user_id) {
      const isRemovedOrInactive = existingUser.is_removed === true || existingUser.is_active === false;
      if (isRemovedOrInactive) {
        const { error: releaseError } = await admin
          .from("users")
          .update({
            roll_number: null,
            student_id: null,
            profile_completed: false,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingUser.id);

        if (releaseError) {
          return NextResponse.json({ error: releaseError.message || "Failed to release roll number." }, { status: 500 });
        }
      } else {
        return NextResponse.json({ error: "Roll number is already registered with another account." }, { status: 409 });
      }
    }

    // Mark as registered in the master table
    await admin.from("students_master").update({
      is_registered: true,
      registered_user_id: auth.user_id
    }).eq("id", student.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Verification error:", err);
    return NextResponse.json({ error: "Internal server error during verification." }, { status: 500 });
  }
}
