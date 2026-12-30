// src/app/api/vision/analyze-shot/route.ts
// Sistema Inmunológico — Server-side Alpha Lab Pro tier enforcement & 1 Free Trial gate
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifySession } from '@/lib/security/verifySession';

function getAdminSupabase() {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    '';
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { student_id, video_metadata, keypoints } = body;

    const supabaseAdmin = getAdminSupabase();

    // ── Server-side verification of Subscription Tier (DevTools Anti-Bypass) ──
    const session = await verifySession();
    const targetStudentId = student_id || session?.userId;

    if (targetStudentId) {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('id, role, subscription_tier, email')
        .eq('id', targetStudentId)
        .maybeSingle();

      const userRole = (profile?.role || session?.role || '').toLowerCase();
      const userTier = (profile?.subscription_tier || session?.subscriptionTier || 'free').toLowerCase();
      const isPrivileged =
        session?.isMasterHQ ||
        userRole === 'coach' ||
        userRole === 'head_coach' ||
        userRole === 'superadmin';

      const isPro =
        isPrivileged ||
        userTier === 'alpha_lab_pro' ||
        userTier === 'pro' ||
        userTier === 'elite' ||
        userTier === 'vip_pro';

      if (!isPro) {
        const { count } = await supabaseAdmin
          .from('physical_training_logs')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', targetStudentId)
          .ilike('coach_notes', '%visión artificial%');

        const trialsUsed = count || 0;
        if (trialsUsed >= 1) {
          return NextResponse.json(
            {
              ok: false,
              paywall: true,
              isExceeded: true,
              error: 'Has utilizado tu prueba gratuita de Cámara IA. Desbloquea 🐺 ALPHA LAB PRO para análisis cinemático y biomecánico ilimitado.',
              subscription_tier: userTier,
              trials_used: trialsUsed,
              max_free_trials: 1
            },
            { status: 403 }
          );
        }
      }
    }

    // Simulación de procesamiento cinemático avanzado estilo HomeCourt / Vision AI
    const calculatedAngle = keypoints?.elbow_angle || 138;
    const releaseTime = 0.75;
    const arcQuality = calculatedAngle > 130 && calculatedAngle < 145 ? 'Óptima (48°)' : 'Plana';

    const analysisResult = {
      student_id: targetStudentId,
      release_time_seconds: releaseTime,
      leg_angle_degrees: keypoints?.leg_angle || 135,
      arc_quality: arcQuality,
      ai_coach_verdict: `Mecánica analizada por visión artificial. Ángulo de codo en ${calculatedAngle}°. Parábola clasificada como ${arcQuality}. Se recomienda mantener el follow-through.`,
      timestamp: new Date().toISOString()
    };

    if (targetStudentId) {
      await supabaseAdmin.from('physical_training_logs').insert({
        student_id: targetStudentId,
        training_date: new Date().toISOString().slice(0, 10),
        coach_notes: analysisResult.ai_coach_verdict
      });
    }

    return NextResponse.json({
      ok: true,
      analysis: analysisResult
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error en procesamiento visual';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
