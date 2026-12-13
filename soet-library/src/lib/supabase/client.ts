import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dummy.supabase.co";
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "dummy_key";

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    console.warn("Missing Supabase browser environment variables. Using dummy values for static build.");
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}

// Do NOT use a singleton - always call createClient() directly
// so it picks up the real env vars at runtime on each call
export const supabase = createClient();
