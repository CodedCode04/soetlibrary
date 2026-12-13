import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const publicExactRoutes = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/request-librarian-access",
  "/auth/request-faculty-access",
  "/about",
  "/privacy",
  "/terms",
  "/help",
  "/qr-test",
  "/books",
]);

const adminOnlyPrefixes = ["/settings", "/users"];
const staffOnlyPrefixes = ["/reports", "/transactions/issue", "/transactions/return"];

function isPublicRoute(pathname: string) {
  return publicExactRoutes.has(pathname);
}

function isAdminOnlyRoute(pathname: string) {
  return adminOnlyPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isStaffOnlyRoute(pathname: string) {
  return staffOnlyPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (
    pathname === "/" &&
    (request.nextUrl.searchParams.has("code") || request.nextUrl.searchParams.has("error"))
  ) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/api/auth/callback";
    return NextResponse.redirect(callbackUrl);
  }

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.endsWith(".ico") ||
    pathname.match(/\.(svg|png|jpg|jpeg|webp|gif|css|js|map)$/)
  ) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    if (!isPublicRoute(pathname)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/auth/login";
      redirectUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  if (!user) {
    if (!isPublicRoute(pathname)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/auth/login";
      redirectUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  let dbUser: {
    role?: string;
    profile_completed?: boolean;
    faculty_privileges_enabled?: boolean;
    approval_status?: string;
    pending_role?: string;
    is_removed?: boolean;
    is_active?: boolean;
  } | null = null;
  try {
    const { data } = await supabase
      .from("users")
      .select("role,profile_completed,faculty_privileges_enabled,approval_status,pending_role,is_removed,is_active")
      .eq("id", user.id)
      .maybeSingle();
    dbUser = data;
  } catch {
    return response;
  }

  const isRemoved = dbUser?.is_removed === true;
  const isActive = typeof dbUser?.is_active === "boolean" ? dbUser.is_active : true;

  const role = dbUser?.role ?? user.user_metadata?.role;
  const normalizedRole = typeof role === "string" ? role.toLowerCase() : role;
  const profileCompleted = dbUser?.profile_completed ?? Boolean(user.user_metadata?.profile_completed);
  const approvalStatus = typeof dbUser?.approval_status === "string"
    ? dbUser.approval_status.toLowerCase()
    : "approved";
  const facultyEnabled = typeof dbUser?.faculty_privileges_enabled === "boolean"
    ? dbUser?.faculty_privileges_enabled
    : typeof user.user_metadata?.faculty_privileges_enabled === "boolean"
      ? user.user_metadata?.faculty_privileges_enabled
      : true;

  if (isRemoved || !isActive) {
    const redirectUrl = request.nextUrl.clone();
    if (normalizedRole === "faculty") {
      redirectUrl.pathname = "/auth/request-faculty-access";
    } else if (normalizedRole === "librarian") {
      redirectUrl.pathname = "/auth/request-librarian-access";
    } else {
      redirectUrl.pathname = "/auth/complete-profile";
    }
    if (pathname !== redirectUrl.pathname) {
      redirectUrl.searchParams.set("reason", "reactivate");
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  if (approvalStatus === "pending" && pathname !== "/auth/pending-approval") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/auth/pending-approval";
    return NextResponse.redirect(redirectUrl);
  }

  if (!profileCompleted && pathname !== "/auth/complete-profile") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/auth/complete-profile";
    return NextResponse.redirect(redirectUrl);
  }

  const isPrivileged = normalizedRole === "admin"
    || normalizedRole === "librarian"
    || (normalizedRole === "faculty" && facultyEnabled);

  if (isAdminOnlyRoute(pathname) && !isPrivileged) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    return NextResponse.redirect(redirectUrl);
  }

  if (isStaffOnlyRoute(pathname) && !isPrivileged) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
