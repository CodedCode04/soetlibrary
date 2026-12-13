import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("books").select("id").limit(1);
    if (error) {
      return NextResponse.json({ status: "error", database: "disconnected" }, { status: 500 });
    }

    return NextResponse.json({ status: "ok", database: "connected" });
  } catch {
    return NextResponse.json({ status: "error", database: "disconnected" }, { status: 500 });
  }
}
