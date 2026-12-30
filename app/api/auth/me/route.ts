import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

function getAdminSupabase() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey);
}

const OWNER_EMAILS = new Set([
  "wildwolvescdmx@gmail.com",
  "ricardo@wildwolves.mx",
  "carlos@wildwolves.mx",
  "director@wildwolves.mx",
]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    let userId = searchParams.get("id");
    let email = searchParams.get("email")?.toLowerCase().trim();

    // Si no vienen en query params, intentar resolver desde la sesión autenticada con cookies
    if (!userId && !email) {
      const cookieHeader = req.headers.get("cookie") || "";
      const supabaseSsr = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll: () => {
              return cookieHeader
                .split(";")
                .map((c) => c.trim().split("="))
                .filter(([name]) => Boolean(name))
                .map(([name, ...val]) => ({ name, value: decodeURIComponent(val.join("=")) }));
            },
            setAll: () => {},
          },
        }
      );

      const { data: authData } = await supabaseSsr.auth.getUser();
      if (authData?.user) {
        userId = authData.user.id;
        email = authData.user.email?.toLowerCase().trim();
      }
    }

    if (!userId && !email) {
      return NextResponse.json({ error: "Sesión no detectada en cookies ni parámetros" }, { status: 401 });
    }

    const supabase = getAdminSupabase();
    let query = supabase.from("profiles").select("*");

    if (userId) {
      query = query.eq("id", userId);
    } else if (email) {
      query = query.eq("email", email);
    }

    const { data: profile, error } = await query.maybeSingle();

    const isOwner = (email && OWNER_EMAILS.has(email)) || false;

    // Auto-heal si es el dueño Ricardo y profiles aún no tiene su fila o falló
    if (isOwner && (!profile || error)) {
      const fallbackId = userId || `owner_ricardo_${Date.now()}`;
      const healedProfile = {
        id: fallbackId,
        email: email || "ricardo@wildwolves.mx",
        full_name: "Coach Ricardo",
        role: "owner_admin",
        status: "active",
        account_category: "master_director",
      };

      try {
        await supabase.from("profiles").upsert(healedProfile);
      } catch (upsertErr) {
        console.warn("Auto-heal upsert warning:", upsertErr);
      }

      return NextResponse.json({
        success: true,
        authenticated: true,
        profile: healedProfile,
        user: { id: fallbackId, email: email || "ricardo@wildwolves.mx" },
        role: "owner_admin",
      });
    }

    if (error && !profile) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const effectiveRole = isOwner ? "owner_admin" : (profile?.role || "student");

    return NextResponse.json({
      success: true,
      authenticated: true,
      profile: profile ? { ...profile, role: effectiveRole } : null,
      user: { id: userId, email },
      role: effectiveRole,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error interno en /api/auth/me" }, { status: 500 });
  }
}
