import "server-only";

import { jwtVerify } from "jose";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

type TokenPayload = {
  user_id: string;
  role: string;
  exp?: number;
};

function getBearerToken(req: NextRequest): string | null {
  const header = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!header?.startsWith("Bearer ")) {
    return null;
  }
  return header.slice(7);
}

export async function verifyToken(req: NextRequest): Promise<TokenPayload | null> {
  const token = getBearerToken(req);
  if (!token) return null;

  const jwtSecret = process.env.SUPABASE_JWT_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    if (!jwtSecret) {
      throw new Error("JWT secret missing");
    }

    const { payload } = await jwtVerify(token, new TextEncoder().encode(jwtSecret));

    const userId = typeof payload.user_id === "string"
      ? payload.user_id
      : typeof payload.sub === "string"
        ? payload.sub
        : null;
    const role = typeof payload.role === "string" ? payload.role : "student";

    if (!userId) return null;

    return {
      user_id: userId,
      role,
      exp: typeof payload.exp === "number" ? payload.exp : undefined,
    };
  } catch {
    if (!supabaseUrl || !supabaseAnonKey) return null;

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user?.id) return null;

    const role = typeof data.user.user_metadata?.role === "string"
      ? data.user.user_metadata.role
      : "student";

    return {
      user_id: data.user.id,
      role,
      exp: undefined,
    };
  }
}
