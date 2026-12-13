import "server-only";

import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dummy.supabase.co";
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "dummy_key";

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.warn("Missing Supabase admin environment variables. Using dummy values for static build.");
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Ensure you only use supabaseAdmin when you are sure env variables exist. 
// For route handlers, it's safer to call createAdminClient() inside the handler.
export const supabaseAdmin = createAdminClient();
