import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

function getSafeRedirectOrigin(request: NextRequest): string {
  const requestUrl = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (forwardedHost && process.env.NODE_ENV !== "development") {
    const forwardedProto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${forwardedProto}://${forwardedHost}`;
  }
  return requestUrl.origin;
}

function getSafeNextPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/dashboard";
  }
  return nextParam;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const oauthError = requestUrl.searchParams.get("error");
  const oauthErrorDescription = requestUrl.searchParams.get("error_description");
  const next = getSafeNextPath(requestUrl.searchParams.get("next"));
  const origin = getSafeRedirectOrigin(request);

  if (oauthError) {
    const errorUrl = new URL("/auth/login", origin);
    errorUrl.searchParams.set("error", oauthError);
    if (oauthErrorDescription) {
      errorUrl.searchParams.set("error_description", oauthErrorDescription);
    }
    return NextResponse.redirect(errorUrl);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    const errorUrl = new URL("/auth/login", origin);
    errorUrl.searchParams.set("error", "supabase_not_configured");
    errorUrl.searchParams.set(
      "error_description",
      "Authentication service is not configured on the server.",
    );
    return NextResponse.redirect(errorUrl);
  }

  if (code) {
    const cookieStore = await cookies();
    const cookiesToApply: Array<{ name: string; value: string; options: CookieOptions }> = [];

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookiesToApply.push({ name, value, options });
            try {
              cookieStore.set(name, value, options);
            } catch {
              // Ignore if cookieStore mutation is disallowed in this context.
            }
          });
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const response = NextResponse.redirect(new URL(next, origin));
      cookiesToApply.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options);
      });
      return response;
    }

    const errorUrl = new URL("/auth/login", origin);
    errorUrl.searchParams.set("error", "auth_callback_error");
    if (error.message) {
      errorUrl.searchParams.set("error_description", error.message);
    }
    return NextResponse.redirect(errorUrl);
  }

  // Something went wrong - redirect to login with error
  const errorUrl = new URL("/auth/login", origin);
  errorUrl.searchParams.set("error", "auth_callback_error");
  errorUrl.searchParams.set("error_description", "Missing authorization code from Google login.");
  return NextResponse.redirect(errorUrl);
}
