import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = body?.email as string | undefined;
  const password = body?.password as string | undefined;
  const name = body?.name as string | undefined;

  if (!email || !password || !name) {
    return NextResponse.json({ error: "Name, email and password are required" }, { status: 400 });
  }

  if (password.length > 72) {
    return NextResponse.json({ error: "Password must be 72 characters or less" }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.json({ error: "Server auth is not configured" }, { status: 500 });
  }

  const client = createClient(url, anonKey);
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
        role: "student",
        profile_completed: false,
      },
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    success: true,
    user: {
      id: data.user?.id,
      email: data.user?.email,
      role: "student",
      name,
    },
  });
}
