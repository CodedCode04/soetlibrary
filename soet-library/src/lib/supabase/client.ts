import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export const isSupabaseBrowserConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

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

let runtimeClientPromise: Promise<SupabaseClient> | null = null;

/**
 * Returns a configured browser Supabase client, falling back to runtime
 * `/api/public/auth-config` when build-time `NEXT_PUBLIC_*` env vars were omitted.
 */
export async function getBrowserClient(): Promise<SupabaseClient> {
  if (isSupabaseBrowserConfigured) {
    return supabase;
  }

  if (!runtimeClientPromise) {
    runtimeClientPromise = fetch("/api/public/auth-config", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Supabase authentication is not configured.");
        }
        const config = (await res.json()) as { url?: string; anonKey?: string };
        if (!config.url || !config.anonKey) {
          throw new Error("Supabase authentication is not configured.");
        }
        return createBrowserClient(config.url, config.anonKey);
      })
      .catch((err) => {
        runtimeClientPromise = null;
        throw err;
      });
  }

  return runtimeClientPromise;
}

/**
 * Starts Google OAuth sign-in via Supabase PKCE flow and redirects back to `/api/auth/callback`.
 */
export async function signInWithGoogleOAuth(nextPath = "/dashboard") {
  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";
  const client = await getBrowserClient();
  return client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(safeNext)}`,
      queryParams: {
        prompt: "select_account",
      },
    },
  });
}
