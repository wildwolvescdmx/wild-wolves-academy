/**
 * lib/security/verifySession.ts
 * Wild Wolves Basketball Academy OS — Sistema Inmunológico
 *
 * Shared server-side JWT verification utility.
 * ALL admin/sync routes MUST use verifyMasterHQ() or verifyCoachOrAdmin()
 * instead of plain-text x-admin-secret headers or cookie reads.
 *
 * Uses @supabase/ssr createServerClient so the signed JWT is validated
 * cryptographically via Supabase's JWKS — not via cookie string comparison.
 */

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

// ─── Canonical admin emails (read-only constant) ────────────────────────────
const MASTER_HQ_EMAILS = new Set([
  "wildwolvescdmx@gmail.com",
  "ricardo@wildwolves.mx",
  "director@wildwolves.mx",
]);

// ─── Helper: build a cookie-backed SSR client ────────────────────────────────
export function getSSRSupabase() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {
          /* read-only in middleware/server routes */
        },
      },
    }
  );
}

// ─── Helper: service-role client for privileged DB reads ────────────────────
export function getServiceSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// ─── Verified session shape ──────────────────────────────────────────────────
export interface VerifiedSession {
  userId: string;
  email: string;
  role: string;
  subscriptionTier: string;
  isMasterHQ: boolean;
  isCoach: boolean;
}

/**
 * Verify a Supabase JWT from the request cookies.
 * Returns null if unauthenticated.
 * Fetches role + subscription_tier from profiles table using the service client
 * so a Free user cannot spoof Alpha Lab Pro via DevTools.
 */
export async function verifySession(): Promise<VerifiedSession | null> {
  try {
    const supabase = getSSRSupabase();
    // getUser() re-validates the JWT against Supabase auth server — cannot be spoofed
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    // Always fetch role + tier from DB with service key — never trust client-side state
    const serviceClient = getServiceSupabase();
    const { data: profile } = await serviceClient
      .from("profiles")
      .select("role, subscription_tier")
      .eq("id", user.id)
      .maybeSingle();

    const email = (user.email ?? "").toLowerCase().trim();
    const role = (profile?.role ?? "").toLowerCase();
    const subscriptionTier = (profile?.subscription_tier ?? "free").toLowerCase();

    return {
      userId: user.id,
      email,
      role,
      subscriptionTier,
      isMasterHQ:
        MASTER_HQ_EMAILS.has(email) ||
        role === "superadmin" ||
        role === "master_hq",
      isCoach: role === "coach" || role === "head_coach" || role === "superadmin",
    };
  } catch {
    return null;
  }
}

/**
 * Strictly requires a verified master_hq / superadmin session.
 * Rejects plain-text header tricks entirely.
 * Returns the session or null.
 */
export async function verifyMasterHQ(): Promise<VerifiedSession | null> {
  const session = await verifySession();
  if (!session) return null;
  if (!session.isMasterHQ) return null;
  return session;
}

/**
 * Requires a coach, head_coach, superadmin, or master_hq session.
 */
export async function verifyCoachOrAdmin(): Promise<VerifiedSession | null> {
  const session = await verifySession();
  if (!session) return null;
  if (!session.isCoach && !session.isMasterHQ) return null;
  return session;
}

/**
 * Returns whether the authenticated user has Alpha Lab Pro access.
 * Fetches tier from DB via service key — cannot be bypassed via DevTools.
 */
export async function verifyAlphaLabPro(): Promise<boolean> {
  const session = await verifySession();
  if (!session) return false;
  // Master HQ always has full access
  if (session.isMasterHQ) return true;
  return session.subscriptionTier === "alpha_lab_pro" ||
    session.subscriptionTier === "pro" ||
    session.subscriptionTier === "elite";
}
