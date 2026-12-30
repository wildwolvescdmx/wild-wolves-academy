// ============================================================
// Wild Wolves CDMX — Idempotent Supabase Upsert Helpers
// Strict client_event_id idempotency across all 7 core tables.
// ============================================================

import { supabase } from './client';
import type { Database } from './types';
import type {
  AthleteProfile,
  ShootingSession,
  Zone14Stats,
  CourtZoneId,
  BiomechanicsFrame,
  AttendanceRecord,
} from '@/types/wildwolves';
import { ZONE_ALIAS_MAP } from '@/types/wildwolves';

export interface UpsertResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  table: keyof Database['public']['Tables'];
}

/**
 * Normalizes zone stats mapping so both spot_* and three_* columns
 * are populated alongside the full 14-zone JSON map.
 */
export function buildZoneStatsRow(
  sessionId: string,
  athleteId: string,
  zoneStats: Partial<Zone14Stats> | Record<string, { makes?: number; attempts?: number }>,
  clientEventId: string
): Database['public']['Tables']['zone_stats']['Insert'] {
  const getStat = (zone: CourtZoneId | string) => {
    const raw = (zoneStats as Record<string, any>)[zone];
    return {
      makes: Number(raw?.makes || 0),
      attempts: Number(raw?.attempts || 0),
    };
  };

  // Spot 3-pointers vs three_* aliases
  const spotCornerLeft = getStat('spot_corner_left').attempts > 0 ? getStat('spot_corner_left') : getStat('three_corner_left');
  const spotWingLeft   = getStat('spot_wing_left').attempts > 0 ? getStat('spot_wing_left') : getStat('three_wing_left');
  const spotTopKey     = getStat('spot_top_key').attempts > 0 ? getStat('spot_top_key') : (getStat('three_top_key').attempts > 0 ? getStat('three_top_key') : getStat('three_top'));
  const spotWingRight  = getStat('spot_wing_right').attempts > 0 ? getStat('spot_wing_right') : getStat('three_wing_right');
  const spotCornerRight= getStat('spot_corner_right').attempts > 0 ? getStat('spot_corner_right') : getStat('three_corner_right');

  const paint           = getStat('paint');
  const restrictedRim   = getStat('restricted_rim');
  const shortCornerLeft = getStat('short_corner_left');
  const shortCornerRight= getStat('short_corner_right');
  const elbowLeft       = getStat('elbow_left');
  const elbowRight      = getStat('elbow_right');
  const midCenter       = getStat('mid_center');
  const midLeft         = getStat('mid_left');
  const midRight        = getStat('mid_right');

  // Calculate totals
  const allZones = [
    paint, restrictedRim, shortCornerLeft, shortCornerRight,
    elbowLeft, elbowRight, midCenter, midLeft, midRight,
    spotCornerLeft, spotWingLeft, spotTopKey, spotWingRight, spotCornerRight
  ];
  const totalMade = allZones.reduce((acc, curr) => acc + curr.makes, 0);
  const totalAttempted = allZones.reduce((acc, curr) => acc + curr.attempts, 0);

  // Build clean canonical 14-zone map
  const canonicalMap: Zone14Stats = {
    paint,
    restricted_rim: restrictedRim,
    short_corner_left: shortCornerLeft,
    short_corner_right: shortCornerRight,
    elbow_left: elbowLeft,
    elbow_right: elbowRight,
    mid_center: midCenter,
    mid_left: midLeft,
    mid_right: midRight,
    spot_corner_left: spotCornerLeft,
    spot_wing_left: spotWingLeft,
    spot_top_key: spotTopKey,
    spot_wing_right: spotWingRight,
    spot_corner_right: spotCornerRight,
    three_corner_left: spotCornerLeft,
    three_wing_left: spotWingLeft,
    three_top_key: spotTopKey,
    three_wing_right: spotWingRight,
    three_corner_right: spotCornerRight,
  };

  return {
    client_event_id: clientEventId,
    session_id: sessionId,
    athlete_id: athleteId,

    paint_made: paint.makes,
    paint_attempts: paint.attempts,
    restricted_rim_made: restrictedRim.makes,
    restricted_rim_attempts: restrictedRim.attempts,
    short_corner_left_made: shortCornerLeft.makes,
    short_corner_left_attempts: shortCornerLeft.attempts,
    short_corner_right_made: shortCornerRight.makes,
    short_corner_right_attempts: shortCornerRight.attempts,

    elbow_left_made: elbowLeft.makes,
    elbow_left_attempts: elbowLeft.attempts,
    elbow_right_made: elbowRight.makes,
    elbow_right_attempts: elbowRight.attempts,
    mid_center_made: midCenter.makes,
    mid_center_attempts: midCenter.attempts,
    mid_left_made: midLeft.makes,
    mid_left_attempts: midLeft.attempts,
    mid_right_made: midRight.makes,
    mid_right_attempts: midRight.attempts,

    spot_corner_left_made: spotCornerLeft.makes,
    spot_corner_left_attempts: spotCornerLeft.attempts,
    spot_wing_left_made: spotWingLeft.makes,
    spot_wing_left_attempts: spotWingLeft.attempts,
    spot_top_key_made: spotTopKey.makes,
    spot_top_key_attempts: spotTopKey.attempts,
    spot_wing_right_made: spotWingRight.makes,
    spot_wing_right_attempts: spotWingRight.attempts,
    spot_corner_right_made: spotCornerRight.makes,
    spot_corner_right_attempts: spotCornerRight.attempts,

    three_corner_left_made: spotCornerLeft.makes,
    three_corner_left_attempts: spotCornerLeft.attempts,
    three_wing_left_made: spotWingLeft.makes,
    three_wing_left_attempts: spotWingLeft.attempts,
    three_top_key_made: spotTopKey.makes,
    three_top_key_attempts: spotTopKey.attempts,
    three_wing_right_made: spotWingRight.makes,
    three_wing_right_attempts: spotWingRight.attempts,
    three_corner_right_made: spotCornerRight.makes,
    three_corner_right_attempts: spotCornerRight.attempts,

    zone_splits: canonicalMap,
    total_made: totalMade,
    total_attempted: totalAttempted,
  };
}

/**
 * 1. Profiles Idempotent Upsert
 */
export async function upsertProfileIdempotent(
  profile: Partial<AthleteProfile> & { id: string },
  clientEventId: string
): Promise<UpsertResult> {
  try {
    const row: Database['public']['Tables']['profiles']['Insert'] = {
      id: profile.id,
      client_event_id: clientEventId,
      full_name: profile.name,
      jersey_number: profile.jerseyNumber,
      division: profile.division,
      position: profile.position,
      dominant_hand: profile.dominantHand,
      height_cm: profile.heightCm,
      weight_kg: profile.weightKg,
      career_stats: (profile.careerStats as any) || null,
      biomechanics_score: profile.biomechanicsScore ?? 0,
      idol_id: profile.idolId,
      avatar_url: profile.avatarUrl,
      status: profile.status,
      activation_code: profile.activationCode,
      subscription_tier: profile.subscriptionTier || 'free',
      birth_date: profile.birthDate,
      guardian_phone: profile.guardianPhone,
      notes: profile.notes,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await (supabase
      .from('profiles') as any)
      .upsert(row, { onConflict: 'client_event_id' })
      .select()
      .maybeSingle();

    if (error) {
      // Fallback: if client_event_id conflict didn't catch an existing profile id, upsert on id
      const { data: idData, error: idError } = await (supabase
        .from('profiles') as any)
        .upsert({ ...row, client_event_id: clientEventId }, { onConflict: 'id' })
        .select()
        .maybeSingle();

      if (idError) return { success: false, error: idError.message, table: 'profiles' };
      return { success: true, data: idData, table: 'profiles' };
    }

    return { success: true, data, table: 'profiles' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'profiles' };
  }
}

/**
 * 2. Shooting Sessions Idempotent Upsert
 * Also synchronizes 14-zone stats and attached biomechanics frames.
 */
export async function upsertShootingSessionIdempotent(
  session: ShootingSession,
  clientEventId: string
): Promise<UpsertResult> {
  const athleteId = session.athleteId || session.playerId;
  if (!athleteId) {
    return { success: false, error: 'athleteId is required for shooting_sessions', table: 'shooting_sessions' };
  }

  try {
    const sessionRow: Database['public']['Tables']['shooting_sessions']['Insert'] = {
      id: session.id,
      client_event_id: clientEventId,
      athlete_id: athleteId,
      session_date: session.date || new Date().toISOString().split('T')[0],
      total_made: session.totalMade || 0,
      total_attempted: session.totalAttempted || 0,
      official_protocol: (session.officialProtocol as any) || null,
      biomechanics_notes: session.biomechanicsNotes || null,
      biomechanics_feedback: (session.biomechanicsFeedback as any) || null,
      session_type: session.sessionType || 'official',
      coach_id: session.coachId || null,
      venue_id: session.venueId || 'deportivo_carmen_serdan',
      updated_at: new Date().toISOString(),
    };

    const { data: savedSession, error: sessionError } = await (supabase
      .from('shooting_sessions') as any)
      .upsert(sessionRow, { onConflict: 'client_event_id' })
      .select()
      .maybeSingle();

    if (sessionError) {
      return { success: false, error: sessionError.message, table: 'shooting_sessions' };
    }

    const actualSessionId = (savedSession as any)?.id || session.id;

    // 2. Upsert Zone Stats
    if (session.zoneStats) {
      const zoneStatsEventId = `${clientEventId}-zone-stats`;
      const zoneStatsRow = buildZoneStatsRow(actualSessionId, athleteId, session.zoneStats, zoneStatsEventId);
      const { error: zoneErr } = await (supabase
        .from('zone_stats') as any)
        .upsert(zoneStatsRow, { onConflict: 'client_event_id' });

      if (zoneErr) {
        console.warn('Notice zone_stats sync warning:', zoneErr.message);
      }
    }

    // 3. Upsert Biomechanics Frames if provided
    if (Array.isArray(session.biomechanicsFrames) && session.biomechanicsFrames.length > 0) {
      const bioEventId = `${clientEventId}-bio-frames`;
      await upsertBiomechanicsLogsIdempotent(
        actualSessionId,
        athleteId,
        session.biomechanicsFrames,
        bioEventId
      );
    }

    return { success: true, data: savedSession, table: 'shooting_sessions' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'shooting_sessions' };
  }
}

/**
 * 3. Zone Stats Idempotent Upsert
 */
export async function upsertZoneStatsIdempotent(
  sessionId: string,
  athleteId: string,
  zoneStats: Partial<Zone14Stats>,
  clientEventId: string
): Promise<UpsertResult> {
  try {
    const row = buildZoneStatsRow(sessionId, athleteId, zoneStats, clientEventId);
    const { data, error } = await (supabase
      .from('zone_stats') as any)
      .upsert(row, { onConflict: 'client_event_id' })
      .select()
      .maybeSingle();

    if (error) return { success: false, error: error.message, table: 'zone_stats' };
    return { success: true, data, table: 'zone_stats' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'zone_stats' };
  }
}

/**
 * 4. Biomechanics Logs Idempotent Upsert
 */
export async function upsertBiomechanicsLogsIdempotent(
  sessionId: string | null,
  athleteId: string,
  frames: BiomechanicsFrame[],
  clientEventId: string
): Promise<UpsertResult> {
  try {
    const summaryFrame = frames[frames.length - 1] || frames[0] || {};
    const row: Database['public']['Tables']['biomechanics_logs']['Insert'] = {
      client_event_id: clientEventId,
      session_id: sessionId,
      athlete_id: athleteId,
      frame_index: summaryFrame.frameIndex || frames.length,
      timestamp_ms: summaryFrame.timestampMs || 0,
      knee_angle_deg: summaryFrame.kneeAngleDeg || 0,
      elbow_angle_deg: summaryFrame.elbowAngleDeg || 0,
      release_height_ratio: summaryFrame.releaseHeightRatio || 0,
      balance: summaryFrame.balance || 100,
      hip_rotation_deg: summaryFrame.hipRotationDeg ?? null,
      shoulder_alignment_deg: summaryFrame.shoulderAlignmentDeg ?? null,
      wrist_snap_score: summaryFrame.wristSnapScore ?? null,
      confidence: summaryFrame.confidence || 1.0,
      raw_frames: frames as any,
    };

    const { data, error } = await (supabase
      .from('biomechanics_logs') as any)
      .upsert(row, { onConflict: 'client_event_id' })
      .select()
      .maybeSingle();

    if (error) return { success: false, error: error.message, table: 'biomechanics_logs' };
    return { success: true, data, table: 'biomechanics_logs' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'biomechanics_logs' };
  }
}

/**
 * 5. Daily Attendance Idempotent Upsert
 */
export async function upsertDailyAttendanceIdempotent(
  attendance: AttendanceRecord | {
    student_id: string;
    date: string;
    shift?: string;
    status?: string;
    notes?: string;
  },
  clientEventId: string
): Promise<UpsertResult> {
  try {
    // Support both AttendanceRecord model and raw daily row
    if ('presentPlayerIds' in attendance) {
      // Multiple athletes in attendance record: upsert for each athlete
      const results: any[] = [];
      for (const studentId of attendance.presentPlayerIds) {
        const row: Database['public']['Tables']['daily_attendance']['Insert'] = {
          client_event_id: `${clientEventId}-${studentId}`,
          student_id: studentId,
          date: attendance.date,
          shift: 'vespertino_5_7',
          status: 'presente',
          notes: attendance.notes || null,
        };
        const { data, error } = await (supabase
          .from('daily_attendance') as any)
          .upsert(row, { onConflict: 'client_event_id' })
          .select()
          .maybeSingle();

        if (error) {
          // If client_event_id conflict constraint isn't active on remote yet, try composite
          await (supabase.from('daily_attendance') as any).upsert(row, { onConflict: 'student_id,date,shift' });
        } else {
          results.push(data);
        }
      }
      return { success: true, data: results, table: 'daily_attendance' };
    } else {
      const row: Database['public']['Tables']['daily_attendance']['Insert'] = {
        client_event_id: clientEventId,
        student_id: attendance.student_id,
        date: attendance.date || new Date().toISOString().split('T')[0],
        shift: attendance.shift || 'vespertino_5_7',
        status: attendance.status || 'presente',
        notes: attendance.notes || null,
      };

      const { data, error } = await (supabase
        .from('daily_attendance') as any)
        .upsert(row, { onConflict: 'client_event_id' })
        .select()
        .maybeSingle();

      if (error) {
        const { data: fbData, error: fbError } = await (supabase
          .from('daily_attendance') as any)
          .upsert(row, { onConflict: 'student_id,date,shift' })
          .select()
          .maybeSingle();

        if (fbError) return { success: false, error: fbError.message, table: 'daily_attendance' };
        return { success: true, data: fbData, table: 'daily_attendance' };
      }

      return { success: true, data, table: 'daily_attendance' };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'daily_attendance' };
  }
}

/**
 * 6. Payment Transaction Idempotent Upsert
 */
export async function upsertPaymentTransactionIdempotent(
  transaction: {
    student_id: string;
    amount_paid: number;
    previous_debt?: number;
    remaining_debt?: number;
    payment_method?: string;
    transaction_type?: string;
    notes?: string;
    venue?: string;
  },
  clientEventId: string
): Promise<UpsertResult> {
  try {
    const row: Database['public']['Tables']['payment_transactions_history']['Insert'] = {
      client_event_id: clientEventId,
      student_id: transaction.student_id,
      amount_paid: transaction.amount_paid,
      previous_debt: transaction.previous_debt ?? 0,
      remaining_debt: transaction.remaining_debt ?? 0,
      payment_method: transaction.payment_method || 'efectivo',
      transaction_type: transaction.transaction_type || 'abono',
      notes: transaction.notes || null,
      venue: transaction.venue || 'Deportivo Carmen Serdán',
    };

    const { data, error } = await (supabase
      .from('payment_transactions_history') as any)
      .upsert(row, { onConflict: 'client_event_id' })
      .select()
      .maybeSingle();

    if (error) return { success: false, error: error.message, table: 'payment_transactions_history' };
    return { success: true, data, table: 'payment_transactions_history' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'payment_transactions_history' };
  }
}

/**
 * 7. Detailed Test Record Idempotent Upsert
 */
export async function upsertDetailedTestRecordIdempotent(
  testRecord: {
    student_id: string;
    coach_id?: string;
    evaluation_date?: string;
    athletic_level_assessed?: string;
    overall_ovr?: number;
    jump_rope_count?: number;
    short_range_shots_made?: number;
    mid_range_shots_made?: number;
    three_point_shots_made?: number;
    coach_feedback?: string;
    [key: string]: any;
  },
  clientEventId: string
): Promise<UpsertResult> {
  try {
    const row: Database['public']['Tables']['detailed_test_records']['Insert'] = {
      client_event_id: clientEventId,
      student_id: testRecord.student_id,
      coach_id: testRecord.coach_id || null,
      evaluation_date: testRecord.evaluation_date || new Date().toISOString().split('T')[0],
      athletic_level_assessed: testRecord.athletic_level_assessed || 'iniciacion_adaptacion',
      overall_ovr: testRecord.overall_ovr ?? 75,
      jump_rope_count: testRecord.jump_rope_count ?? 0,
      short_range_shots_made: testRecord.short_range_shots_made ?? 0,
      mid_range_shots_made: testRecord.mid_range_shots_made ?? 0,
      three_point_shots_made: testRecord.three_point_shots_made ?? 0,
      court_laps_count: testRecord.court_laps_count ?? 20,
      squats_count: testRecord.squats_count ?? 50,
      pushups_count: testRecord.pushups_count ?? 30,
      plank_seconds: testRecord.plank_seconds ?? 60,
      coach_feedback: testRecord.coach_feedback || 'Sincronizado vía Motor de Cancha V2.',
    };

    const { data, error } = await (supabase
      .from('detailed_test_records') as any)
      .upsert(row, { onConflict: 'client_event_id' })
      .select()
      .maybeSingle();

    if (error) {
      // Fallback on conflict of student_id,evaluation_date
      const { data: fbData, error: fbError } = await (supabase
        .from('detailed_test_records') as any)
        .upsert(row, { onConflict: 'student_id,evaluation_date' })
        .select()
        .maybeSingle();

      if (fbError) return { success: false, error: fbError.message, table: 'detailed_test_records' };
      return { success: true, data: fbData, table: 'detailed_test_records' };
    }

    return { success: true, data, table: 'detailed_test_records' };
  } catch (err: any) {
    return { success: false, error: err?.message || String(err), table: 'detailed_test_records' };
  }
}
