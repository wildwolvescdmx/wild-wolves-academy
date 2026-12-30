-- ==============================================================================
-- WILD WOLVES BASKETBALL ACADEMY CDMX — IDEMPOTENT OFFLINE-FIRST SYNC MIGRATION
-- Tables: profiles, shooting_sessions, zone_stats, biomechanics_logs,
--         daily_attendance, payment_transactions_history, detailed_test_records
-- Strict Idempotency via client_event_id UUID UNIQUE
-- Sede Oficial: Deportivo Carmen Serdán, CDMX
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. EXTEND PROFILES WITH IDEMPOTENCY & ATHLETE TELEMETRY
ALTER TABLE IF EXISTS public.profiles
ADD COLUMN IF NOT EXISTS client_event_id UUID UNIQUE,
ADD COLUMN IF NOT EXISTS division TEXT CHECK (division IN ('Juvenil', 'Varonil', 'Femenil') OR division IS NULL),
ADD COLUMN IF NOT EXISTS position TEXT CHECK (position IN ('Base', 'Escolta', 'Alero', 'Ala-Pívot', 'Pívot') OR position IS NULL),
ADD COLUMN IF NOT EXISTS dominant_hand TEXT DEFAULT 'Derecha',
ADD COLUMN IF NOT EXISTS height_cm NUMERIC,
ADD COLUMN IF NOT EXISTS weight_kg NUMERIC,
ADD COLUMN IF NOT EXISTS career_stats JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS biomechanics_score NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS idol_id TEXT,
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free',
ADD COLUMN IF NOT EXISTS guardian_phone TEXT;

CREATE INDEX IF NOT EXISTS idx_profiles_client_event_id ON public.profiles(client_event_id);

-- 2. CREATE SHOOTING_SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.shooting_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id UUID UNIQUE NOT NULL,
  athlete_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_made INT NOT NULL DEFAULT 0,
  total_attempted INT NOT NULL DEFAULT 0,
  official_protocol JSONB DEFAULT NULL,
  biomechanics_notes TEXT,
  biomechanics_feedback JSONB DEFAULT NULL,
  session_type TEXT DEFAULT 'official' CHECK (session_type IN ('official', 'practice', 'evaluation')),
  coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  venue_id TEXT DEFAULT 'deportivo_carmen_serdan',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_shooting_sessions_client_event_id ON public.shooting_sessions(client_event_id);
CREATE INDEX IF NOT EXISTS idx_shooting_sessions_athlete_id ON public.shooting_sessions(athlete_id);
CREATE INDEX IF NOT EXISTS idx_shooting_sessions_date ON public.shooting_sessions(session_date DESC);

-- Enable RLS
ALTER TABLE public.shooting_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "shooting_sessions_all_policy" ON public.shooting_sessions;
CREATE POLICY "shooting_sessions_all_policy" ON public.shooting_sessions
  FOR ALL USING (true) WITH CHECK (true);

-- 3. CREATE ZONE_STATS TABLE (Supports both spot_* canonical and three_* aliases + JSONB splits)
CREATE TABLE IF NOT EXISTS public.zone_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id UUID UNIQUE NOT NULL,
  session_id UUID NOT NULL REFERENCES public.shooting_sessions(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,

  -- Paint & Close Range
  paint_made INT DEFAULT 0,
  paint_attempts INT DEFAULT 0,
  restricted_rim_made INT DEFAULT 0,
  restricted_rim_attempts INT DEFAULT 0,
  short_corner_left_made INT DEFAULT 0,
  short_corner_left_attempts INT DEFAULT 0,
  short_corner_right_made INT DEFAULT 0,
  short_corner_right_attempts INT DEFAULT 0,

  -- Mid Range
  elbow_left_made INT DEFAULT 0,
  elbow_left_attempts INT DEFAULT 0,
  elbow_right_made INT DEFAULT 0,
  elbow_right_attempts INT DEFAULT 0,
  mid_center_made INT DEFAULT 0,
  mid_center_attempts INT DEFAULT 0,
  mid_left_made INT DEFAULT 0,
  mid_left_attempts INT DEFAULT 0,
  mid_right_made INT DEFAULT 0,
  mid_right_attempts INT DEFAULT 0,

  -- Canonical 3-point spots (spot_*)
  spot_corner_left_made INT DEFAULT 0,
  spot_corner_left_attempts INT DEFAULT 0,
  spot_wing_left_made INT DEFAULT 0,
  spot_wing_left_attempts INT DEFAULT 0,
  spot_top_key_made INT DEFAULT 0,
  spot_top_key_attempts INT DEFAULT 0,
  spot_wing_right_made INT DEFAULT 0,
  spot_wing_right_attempts INT DEFAULT 0,
  spot_corner_right_made INT DEFAULT 0,
  spot_corner_right_attempts INT DEFAULT 0,

  -- Alias 3-point spots (three_* for direct CV/frontend compatibility)
  three_corner_left_made INT DEFAULT 0,
  three_corner_left_attempts INT DEFAULT 0,
  three_wing_left_made INT DEFAULT 0,
  three_wing_left_attempts INT DEFAULT 0,
  three_top_key_made INT DEFAULT 0,
  three_top_key_attempts INT DEFAULT 0,
  three_wing_right_made INT DEFAULT 0,
  three_wing_right_attempts INT DEFAULT 0,
  three_corner_right_made INT DEFAULT 0,
  three_corner_right_attempts INT DEFAULT 0,

  -- Full JSON representation of 14-zone stats
  zone_splits JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_made INT DEFAULT 0,
  total_attempted INT DEFAULT 0,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_zone_stats_client_event_id ON public.zone_stats(client_event_id);
CREATE INDEX IF NOT EXISTS idx_zone_stats_session_id ON public.zone_stats(session_id);
CREATE INDEX IF NOT EXISTS idx_zone_stats_athlete_id ON public.zone_stats(athlete_id);

-- Enable RLS
ALTER TABLE public.zone_stats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "zone_stats_all_policy" ON public.zone_stats;
CREATE POLICY "zone_stats_all_policy" ON public.zone_stats
  FOR ALL USING (true) WITH CHECK (true);

-- 4. CREATE BIOMECHANICS_LOGS TABLE
CREATE TABLE IF NOT EXISTS public.biomechanics_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_event_id UUID UNIQUE NOT NULL,
  session_id UUID REFERENCES public.shooting_sessions(id) ON DELETE SET NULL,
  athlete_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  frame_index INT DEFAULT 0,
  timestamp_ms INT DEFAULT 0,
  knee_angle_deg NUMERIC DEFAULT 0,
  elbow_angle_deg NUMERIC DEFAULT 0,
  release_height_ratio NUMERIC DEFAULT 0,
  balance NUMERIC DEFAULT 100,
  hip_rotation_deg NUMERIC,
  shoulder_alignment_deg NUMERIC,
  wrist_snap_score NUMERIC,
  confidence NUMERIC DEFAULT 1.0,
  raw_frames JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_biomechanics_logs_client_event_id ON public.biomechanics_logs(client_event_id);
CREATE INDEX IF NOT EXISTS idx_biomechanics_logs_session_id ON public.biomechanics_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_biomechanics_logs_athlete_id ON public.biomechanics_logs(athlete_id);

-- Enable RLS
ALTER TABLE public.biomechanics_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "biomechanics_logs_all_policy" ON public.biomechanics_logs;
CREATE POLICY "biomechanics_logs_all_policy" ON public.biomechanics_logs
  FOR ALL USING (true) WITH CHECK (true);

-- 5. ENSURE CLIENT_EVENT_ID ON DAILY_ATTENDANCE
ALTER TABLE IF EXISTS public.daily_attendance
ADD COLUMN IF NOT EXISTS client_event_id UUID UNIQUE;

CREATE INDEX IF NOT EXISTS idx_daily_attendance_client_event_id ON public.daily_attendance(client_event_id);

-- 6. ENSURE CLIENT_EVENT_ID ON PAYMENT_TRANSACTIONS_HISTORY
ALTER TABLE IF EXISTS public.payment_transactions_history
ADD COLUMN IF NOT EXISTS client_event_id UUID UNIQUE;

CREATE INDEX IF NOT EXISTS idx_payment_transactions_client_event_id ON public.payment_transactions_history(client_event_id);

-- 7. ENSURE CLIENT_EVENT_ID ON DETAILED_TEST_RECORDS
ALTER TABLE IF EXISTS public.detailed_test_records
ADD COLUMN IF NOT EXISTS client_event_id UUID UNIQUE;

CREATE INDEX IF NOT EXISTS idx_detailed_test_records_client_event_id ON public.detailed_test_records(client_event_id);
