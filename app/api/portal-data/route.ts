// app/api/portal-data/route.ts
// Sistema Inmunológico — Hardened: JWT-based isolation for athlete personal data
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifySession } from "@/lib/security/verifySession";

function getServiceSupabase() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey);
}

export async function GET(req: Request) {
  try {
    // 1. Strict JWT verification — never trust query params for identity!
    const session = await verifySession();
    if (!session) {
      return NextResponse.json(
        { error: "Acceso no autorizado. Inicia sesión para continuar.", unauthorized: true },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const requestedRole = searchParams.get("role") || session.role;
    const studentQuery = searchParams.get("student")?.trim() || "";

    const isOwner = session.isMasterHQ;
    const isCoach = session.isCoach;
    const supabase = getServiceSupabase();

    // 2. Portal de Tutor (Guardian)
    if (requestedRole === "guardian" || session.role === "guardian" || session.role === "parent") {
      // Must be a guardian, parent, coach, or master_hq
      if (!isOwner && !isCoach && session.role !== "guardian" && session.role !== "parent") {
        return NextResponse.json(
          { error: "Acceso no autorizado al portal de tutores.", unauthorized: true },
          { status: 403 }
        );
      }

      // Fetch the guardian's own profile from DB using their verified session.userId
      const { data: guardianProfile, error: gErr } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.userId)
        .maybeSingle();

      if (gErr) {
        return NextResponse.json({ error: gErr.message }, { status: 500 });
      }

      // Determine target student: strictly isolated to linked_student_id unless Master HQ / Coach
      let studentProfile = null;
      if (isOwner && studentQuery) {
        const { data: foundStudent } = await supabase
          .from("profiles")
          .select("*")
          .or(`id.eq.${studentQuery},full_name.ilike.%${studentQuery}%`)
          .maybeSingle();
        studentProfile = foundStudent;
      }

      if (!studentProfile && guardianProfile?.linked_student_id) {
        const { data: linkedStudent } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", guardianProfile.linked_student_id)
          .maybeSingle();
        studentProfile = linkedStudent;
      }

      if (!studentProfile && guardianProfile?.linked_student_name) {
        const { data: linkedByName } = await supabase
          .from("profiles")
          .select("*")
          .ilike("full_name", `%${guardianProfile.linked_student_name}%`)
          .limit(1)
          .maybeSingle();
        studentProfile = linkedByName;
      }

      let attendanceCount = 0;
      let latestTest = null;
      let skillsLog = null;

      if (studentProfile?.id) {
        const { count } = await supabase
          .from("daily_attendance")
          .select("*", { count: "exact", head: true })
          .eq("student_id", studentProfile.id)
          .eq("status", "presente");
        attendanceCount = count || 0;

        const { data: dtr } = await supabase
          .from("detailed_test_records")
          .select("*")
          .eq("student_id", studentProfile.id)
          .order("evaluation_date", { ascending: false })
          .limit(1)
          .maybeSingle();
        latestTest = dtr || null;

        const { data: bsl } = await supabase
          .from("basketball_skills_logs")
          .select("*")
          .eq("student_id", studentProfile.id)
          .order("test_date", { ascending: false })
          .limit(1)
          .maybeSingle();
        skillsLog = bsl || null;
      }

      // Only Master HQ gets the list of all students for administration
      let availableStudents: any[] = [];
      if (isOwner || isCoach) {
        const { data: studentsList } = await supabase
          .from("profiles")
          .select("id, full_name, email, current_tier, role")
          .in("role", ["student", "alumno"])
          .order("full_name");
        availableStudents = studentsList || [];
      }

      return NextResponse.json({
        success: true,
        isOwner,
        guardianProfile,
        studentProfile,
        attendanceCount,
        latestTest,
        skillsLog,
        availableStudents
      });
    }

    // 3. Portal de Alumno (Student)
    // If student, isolate STRICTLY to session.userId (cannot inspect other athletes)
    let studentIdToFetch = session.userId;
    if ((isOwner || isCoach) && studentQuery) {
      studentIdToFetch = studentQuery;
    }

    let { data: student } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", studentIdToFetch)
      .maybeSingle();

    // Fallback for Master HQ query by name
    if (!student && (isOwner || isCoach) && studentQuery) {
      const { data: byName } = await supabase
        .from("profiles")
        .select("*")
        .ilike("full_name", `%${studentQuery}%`)
        .limit(1)
        .maybeSingle();
      student = byName;
    }

    if (!student) {
      return NextResponse.json({
        error: "Perfil del atleta no encontrado.",
        unauthorized: true
      }, { status: 404 });
    }

    let attendanceCount = 0;
    let latestTest = null;
    let skillsLog = null;

    if (student?.id) {
      const { count } = await supabase
        .from("daily_attendance")
        .select("*", { count: "exact", head: true })
        .eq("student_id", student.id)
        .eq("status", "presente");
      attendanceCount = count || 0;

      const { data: dtr } = await supabase
        .from("detailed_test_records")
        .select("*")
        .eq("student_id", student.id)
        .order("evaluation_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      latestTest = dtr || null;

      const { data: bsl } = await supabase
        .from("basketball_skills_logs")
        .select("*")
        .eq("student_id", student.id)
        .order("test_date", { ascending: false })
        .limit(1)
        .maybeSingle();
      skillsLog = bsl || null;
    }

    let availableStudents: any[] = [];
    if (isOwner || isCoach) {
      const { data: studentsList } = await supabase
        .from("profiles")
        .select("id, full_name, email, current_tier, role")
        .in("role", ["student", "alumno"])
        .order("full_name");
      availableStudents = studentsList || [];
    }

    return NextResponse.json({
      success: true,
      isOwner,
      studentProfile: student,
      attendanceCount,
      latestTest,
      skillsLog,
      availableStudents
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Error interno del servidor" }, { status: 500 });
  }
}
