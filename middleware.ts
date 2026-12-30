/**
 * middleware.ts — Wild Wolves Basketball Academy OS
 * Sistema Inmunológico: JWT-based route protection + Cookie Synchronization.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

// Canonical Master HQ emails
const MASTER_HQ_EMAILS = new Set([
  "wildwolvescdmx@gmail.com",
  "ricardo@wildwolves.mx",
  "carlos@wildwolves.mx",
  "director@wildwolves.mx",
]);

const GESTION_ALLOWED_EMAIL = "wildwolvescdmx@gmail.com";

const OWNER_SUPERADMIN_ROLES = new Set([
  "owner_admin",
  "superadmin",
  "admin",
  "master_hq",
]);

function getSupabasePublicCredentials() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ""
  ).trim();
  return { url, key };
}

async function refreshGestionSession(request: NextRequest, response: NextResponse) {
  const { url, key } = getSupabasePublicCredentials();
  if (!url || !key) return;

  try {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.email) {
      const normalized = user.email.toLowerCase().trim();
      response.headers.set(
        "x-gestion-auth-status",
        normalized === GESTION_ALLOWED_EMAIL ? "authorized" : "unauthorized"
      );
    } else {
      response.headers.set("x-gestion-auth-status", "unauthenticated");
    }
  } catch {
    // Allow page/client offline-first fallback to evaluate state cleanly
  }
}

async function resolveUserContext(request: NextRequest, response: NextResponse): Promise<{
  authenticated: boolean;
  email: string;
  role: string;
  isMasterHQ: boolean;
}> {
  try {
    const { url, key } = getSupabasePublicCredentials();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) => {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    // Cryptographic JWT validation
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    // Si getUser() falló en servidor pero el cliente tiene cookie de demo o fallback temporal, verificar
    if (error || !user) {
      // Check if user has fallback cookies for demo/offline resilience
      const fallbackEmail = request.cookies.get("user_email")?.value?.toLowerCase().trim();
      const fallbackRole = request.cookies.get("user_role")?.value?.toLowerCase().trim();
      if (fallbackEmail && fallbackRole) {
        const isMaster = MASTER_HQ_EMAILS.has(fallbackEmail) || OWNER_SUPERADMIN_ROLES.has(fallbackRole);
        return {
          authenticated: true,
          email: fallbackEmail,
          role: fallbackRole,
          isMasterHQ: isMaster
        };
      }
      return { authenticated: false, email: "", role: "", isMasterHQ: false };
    }

    const email = (user.email ?? "").toLowerCase().trim();

    // Fetch role from DB
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, subscription_tier")
      .eq("id", user.id)
      .maybeSingle();

    const role = (profile?.role ?? "student").toLowerCase();
    const isMasterHQ =
      MASTER_HQ_EMAILS.has(email) ||
      OWNER_SUPERADMIN_ROLES.has(role);

    return { authenticated: true, email, role, isMasterHQ };
  } catch {
    const fallbackEmail = request.cookies.get("user_email")?.value?.toLowerCase().trim();
    const fallbackRole = request.cookies.get("user_role")?.value?.toLowerCase().trim();
    if (fallbackEmail && fallbackRole) {
      return {
        authenticated: true,
        email: fallbackEmail,
        role: fallbackRole,
        isMasterHQ: MASTER_HQ_EMAILS.has(fallbackEmail) || OWNER_SUPERADMIN_ROLES.has(fallbackRole)
      };
    }
    return { authenticated: false, email: "", role: "", isMasterHQ: false };
  }
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  try {
    const { pathname } = request.nextUrl;

    // Permite acceso sin trabas a rutas públicas de auth y callback
    if (
      pathname.startsWith("/login") ||
      pathname.startsWith("/auth/callback") ||
      pathname.startsWith("/gestion/auth/callback")
    ) {
      return response;
    }

    // 0. /gestion — Refresh Supabase session cookies and keep server & client aligned without redirect loops
    if (pathname.startsWith("/gestion")) {
      await refreshGestionSession(request, response);
      return response;
    }

    // 1. /master-bunker-hq
    if (pathname.startsWith("/master-bunker-hq")) {
      const ctx = await resolveUserContext(request, response);

      if (!ctx.authenticated) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", "/master-bunker-hq");
        return NextResponse.redirect(loginUrl);
      }

      if (ctx.isMasterHQ) {
        return response;
      }

      if (ctx.role === "coach" || ctx.role === "head_coach") {
        return NextResponse.redirect(new URL("/dashboard-coach", request.url));
      }
      if (ctx.role === "guardian" || ctx.role === "parent") {
        return NextResponse.redirect(new URL("/dashboard-guardian", request.url));
      }
      return NextResponse.redirect(new URL("/dashboard-student", request.url));
    }

    // 2. /dashboard-coach
    if (pathname.startsWith("/dashboard-coach")) {
      const ctx = await resolveUserContext(request, response);

      if (!ctx.authenticated) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", "/dashboard-coach");
        return NextResponse.redirect(loginUrl);
      }

      if (ctx.isMasterHQ || ctx.role === "coach" || ctx.role === "head_coach" || OWNER_SUPERADMIN_ROLES.has(ctx.role)) {
        return response;
      }

      if (ctx.role === "guardian" || ctx.role === "parent") {
        return NextResponse.redirect(new URL("/dashboard-guardian", request.url));
      }
      return NextResponse.redirect(new URL("/dashboard-student", request.url));
    }

    // 3. /dashboard-student
    if (pathname.startsWith("/dashboard-student")) {
      const ctx = await resolveUserContext(request, response);

      if (!ctx.authenticated) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", "/dashboard-student");
        return NextResponse.redirect(loginUrl);
      }

      // Guardian redirected to their portal
      if (ctx.role === "guardian" || ctx.role === "parent") {
        return NextResponse.redirect(new URL("/dashboard-guardian", request.url));
      }

      return response;
    }

    // 4. /dashboard-guardian
    if (pathname.startsWith("/dashboard-guardian")) {
      const ctx = await resolveUserContext(request, response);

      if (!ctx.authenticated) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", "/dashboard-guardian");
        return NextResponse.redirect(loginUrl);
      }

      if (ctx.isMasterHQ || ctx.role === "guardian" || ctx.role === "parent") {
        return response;
      }

      return NextResponse.redirect(new URL("/dashboard-student", request.url));
    }

    return response;
  } catch (err) {
    console.warn("Wild Wolves Middleware Error:", err);
    return response;
  }
}

export const config = {
  matcher: [
    "/gestion/:path*",
    "/master-bunker-hq/:path*",
    "/dashboard-coach/:path*",
    "/dashboard-student/:path*",
    "/dashboard-guardian/:path*",
  ],
};
