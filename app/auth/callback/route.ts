import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || "/";

  if (code) {
    const cookieStore = cookies();
    const cookieJar: { name: string; value: string; options: CookieOptions }[] = [];

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "https://dgzuttxfmrfcgsceczql.supabase.co",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        "sb_publishable_SYyJnZPqfIHN5cYH3I-5YQ_foTlKdNa",
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
          set(name: string, value: string, options: CookieOptions) {
            cookieJar.push({ name, value, options });
            try {
              cookieStore.set({ name, value, ...options });
            } catch {}
          },
          remove(name: string, options: CookieOptions) {
            cookieJar.push({ name, value: "", options: { ...options, maxAge: 0 } });
            try {
              cookieStore.delete({ name, ...options });
            } catch {}
          },
        },
      }
    );

    const { error, data } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.user) {
      const userEmail = (data.user.email || "").toLowerCase().trim();
      const isMasterAdmin = 
        userEmail === "wildwolvescdmx@gmail.com" ||
        userEmail === "ricardo@wildwolves.mx" || 
        userEmail === "carlos@wildwolves.mx" || 
        userEmail === "director@wildwolves.mx";

      let role = isMasterAdmin ? "superadmin" : "student";

      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, status, full_name, account_category")
          .eq("id", data.user.id)
          .maybeSingle();

        if (isMasterAdmin) {
          role = "superadmin";
          await supabase.from("profiles").upsert({
            id: data.user.id,
            email: data.user.email,
            full_name: profile?.full_name || "Coach Ricardo (Director General)",
            role: "superadmin",
            status: "active",
            is_provisional: false,
          });
        } else if (profile?.role === "guardian" || profile?.role === "parent" || profile?.account_category === "guardian_family") {
          role = "guardian";
        } else if (profile?.role) {
          role = profile.role;
        } else {
          const newUserName = (
            data.user.user_metadata?.full_name ||
            data.user.user_metadata?.name ||
            ""
          ).trim();

          await supabase.from("profiles").upsert({
            id: data.user.id,
            email: data.user.email,
            full_name: newUserName || "Atleta Wild Wolves",
            role: "student",
            user_type: "student",
            account_category: "student",
            status: "active",
            is_provisional: false,
          });
        }
      } catch (e) {
        console.warn("Aviso en profile de callback:", e);
      }

      // Determinar destino según rol
      let targetPath = "/dashboard-student";
      if (role === "superadmin" || isMasterAdmin) {
        targetPath = "/master-bunker-hq";
      } else if (role === "coach") {
        targetPath = "/dashboard-coach";
      } else if (role === "guardian" || role === "parent") {
        targetPath = "/dashboard-guardian";
      }

      const res = NextResponse.redirect(new URL(targetPath, requestUrl.origin));

      // 1. Aplicar TODAS las cookies de sesión emitidas por Supabase SSR al objeto Response
      cookieJar.forEach(({ name, value, options }) => {
        res.cookies.set(name, value, {
          ...options,
          path: "/",
          sameSite: "lax",
          maxAge: options.maxAge ?? 60 * 60 * 24 * 365,
        });
      });

      // 2. Establecer roles y correos canónicos
      res.cookies.set("user_role", role, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
      if (data.user.email) {
        res.cookies.set("user_email", data.user.email, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
      }

      return res;
    }
  }

  return NextResponse.redirect(new URL(next, requestUrl.origin));
}
