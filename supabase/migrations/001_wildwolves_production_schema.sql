-- ==============================================================================
-- WILD WOLVES CDMX (CARMEN SERDÁN OS) - PRODUCTION SUPABASE SCHEMA & STRICT RLS
-- Migration: 001_wildwolves_production_schema.sql (Hotfixed & Fully Idempotent)
-- ==============================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE (Linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'athlete_free' CHECK (role IN ('coach', 'athlete_pro', 'athlete_free', 'parent')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  pro_status TEXT NOT NULL DEFAULT 'free' CHECK (pro_status IN ('active', 'expired', 'free')),
  pro_expires_at TIMESTAMPTZ,
  linked_athlete_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Ensure all columns exist even if the table already existed previously
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'athlete_free';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pro_status TEXT NOT NULL DEFAULT 'free';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS linked_athlete_ids UUID[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- 2. ATHLETES TABLE
CREATE TABLE IF NOT EXISTS public.athletes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  parent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  jersey_number INTEGER NOT NULL DEFAULT 0,
  gender TEXT NOT NULL DEFAULT 'varonil' CHECK (gender IN ('varonil', 'femenil')),
  age_group TEXT NOT NULL DEFAULT '13-15',
  height_cm INTEGER NOT NULL DEFAULT 170,
  ball_size INTEGER NOT NULL DEFAULT 7,
  physical_tier INTEGER NOT NULL DEFAULT 0 CHECK (physical_tier >= 0 AND physical_tier <= 8),
  idol_id TEXT NOT NULL DEFAULT 'curry',
  dna_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS full_name TEXT DEFAULT '';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS jersey_number INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT 'varonil';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS age_group TEXT NOT NULL DEFAULT '13-15';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS height_cm INTEGER NOT NULL DEFAULT 170;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS ball_size INTEGER NOT NULL DEFAULT 7;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS physical_tier INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS idol_id TEXT NOT NULL DEFAULT 'curry';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS dna_json JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. TRAINING SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.training_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  session_type TEXT NOT NULL CHECK (session_type IN ('combine_55', 'cancha_ia', 'physical', 'attendance')),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.training_sessions ADD COLUMN IF NOT EXISTS athlete_id UUID REFERENCES public.athletes(id) ON DELETE CASCADE;
ALTER TABLE public.training_sessions ADD COLUMN IF NOT EXISTS session_type TEXT DEFAULT 'cancha_ia';
ALTER TABLE public.training_sessions ADD COLUMN IF NOT EXISTS date DATE NOT NULL DEFAULT CURRENT_DATE;
ALTER TABLE public.training_sessions ADD COLUMN IF NOT EXISTS metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 4. VIDEO ANALYSIS CARDS TABLE (Lightweight thumbnails < 150 KB strictly, never raw video)
CREATE TABLE IF NOT EXISTS public.video_analysis_cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 85 CHECK (score >= 0 AND score <= 100),
  flaw_tags TEXT[] DEFAULT '{}',
  angles_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  keyframes_data_urls JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.video_analysis_cards ADD COLUMN IF NOT EXISTS athlete_id UUID REFERENCES public.athletes(id) ON DELETE CASCADE;
ALTER TABLE public.video_analysis_cards ADD COLUMN IF NOT EXISTS score INTEGER NOT NULL DEFAULT 85;
ALTER TABLE public.video_analysis_cards ADD COLUMN IF NOT EXISTS flaw_tags TEXT[] DEFAULT '{}';
ALTER TABLE public.video_analysis_cards ADD COLUMN IF NOT EXISTS angles_json JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.video_analysis_cards ADD COLUMN IF NOT EXISTS keyframes_data_urls JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 5. MATCHES TABLE
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  opponent_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Varonil Juvenil',
  wolves_score INTEGER NOT NULL DEFAULT 0,
  rival_score INTEGER NOT NULL DEFAULT 0,
  quarter_reached TEXT NOT NULL DEFAULT 'Q4',
  wolves_color TEXT NOT NULL DEFAULT 'Negro',
  rival_color TEXT NOT NULL DEFAULT 'Blanco',
  box_score_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  played_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS opponent_name TEXT DEFAULT '';
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Varonil Juvenil';
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS wolves_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS rival_score INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS quarter_reached TEXT NOT NULL DEFAULT 'Q4';
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS wolves_color TEXT NOT NULL DEFAULT 'Negro';
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS rival_color TEXT NOT NULL DEFAULT 'Blanco';
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS box_score_json JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS played_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- 6. MATCH EVENTS TABLE (Granular Play-by-Play & Whistle Timestamps)
CREATE TABLE IF NOT EXISTS public.match_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  athlete_id UUID REFERENCES public.athletes(id) ON DELETE SET NULL,
  quarter TEXT NOT NULL DEFAULT 'Q1',
  game_clock TEXT NOT NULL DEFAULT '10:00',
  video_timestamp_sec NUMERIC(8, 2) NOT NULL DEFAULT 0,
  event_type TEXT NOT NULL CHECK (event_type IN ('make_2', 'make_3', 'make_ft', 'miss', 'assist', 'rebound', 'steal', 'foul', 'violation', 'whistle', 'rival_pts')),
  zone TEXT,
  meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE;
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS athlete_id UUID REFERENCES public.athletes(id) ON DELETE SET NULL;
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS quarter TEXT NOT NULL DEFAULT 'Q1';
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS game_clock TEXT NOT NULL DEFAULT '10:00';
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS video_timestamp_sec NUMERIC(8, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS event_type TEXT DEFAULT 'make_2';
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS zone TEXT;
ALTER TABLE public.match_events ADD COLUMN IF NOT EXISTS meta_json JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 7. PRO PAYMENTS LEDGER (Append-Only Audit Log)
CREATE TABLE IF NOT EXISTS public.pro_payments_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  athlete_id UUID REFERENCES public.athletes(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  method TEXT NOT NULL CHECK (method IN ('efectivo', 'spei', 'tarjeta')),
  amount_mxn NUMERIC(10, 2) NOT NULL DEFAULT 350.00,
  days_granted INTEGER NOT NULL DEFAULT 30,
  reference_note TEXT,
  activated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS athlete_id UUID REFERENCES public.athletes(id) ON DELETE CASCADE;
ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS method TEXT DEFAULT 'efectivo';
ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS amount_mxn NUMERIC(10, 2) NOT NULL DEFAULT 350.00;
ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS days_granted INTEGER NOT NULL DEFAULT 30;
ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS reference_note TEXT;
ALTER TABLE public.pro_payments_ledger ADD COLUMN IF NOT EXISTS activated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- ==============================================================================
-- STRICT ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_analysis_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pro_payments_ledger ENABLE ROW LEVEL SECURITY;

-- Helper function to check if current user is coach
CREATE OR REPLACE FUNCTION public.is_coach()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'coach'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --- PROFILES POLICIES ---
DROP POLICY IF EXISTS "Profiles read own or coach reads all" ON public.profiles;
CREATE POLICY "Profiles read own or coach reads all"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_coach());

DROP POLICY IF EXISTS "Profiles update own or coach updates all" ON public.profiles;
CREATE POLICY "Profiles update own or coach updates all"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_coach());

DROP POLICY IF EXISTS "Profiles insert on signup" ON public.profiles;
CREATE POLICY "Profiles insert on signup"
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid() OR public.is_coach());

-- --- ATHLETES POLICIES ---
DROP POLICY IF EXISTS "Athletes select policy" ON public.athletes;
CREATE POLICY "Athletes select policy"
  ON public.athletes FOR SELECT
  USING (
    public.is_coach()
    OR user_id = auth.uid()
    OR parent_id = auth.uid()
    OR id IN (
      SELECT unnest(linked_athlete_ids) FROM public.profiles WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Athletes insert/update policy" ON public.athletes;
CREATE POLICY "Athletes insert/update policy"
  ON public.athletes FOR ALL
  USING (public.is_coach() OR user_id = auth.uid());

-- --- TRAINING SESSIONS POLICIES ---
DROP POLICY IF EXISTS "Training sessions select policy" ON public.training_sessions;
CREATE POLICY "Training sessions select policy"
  ON public.training_sessions FOR SELECT
  USING (
    public.is_coach()
    OR athlete_id IN (
      SELECT id FROM public.athletes WHERE user_id = auth.uid() OR parent_id = auth.uid()
    )
    OR athlete_id IN (
      SELECT unnest(linked_athlete_ids) FROM public.profiles WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Training sessions insert policy" ON public.training_sessions;
CREATE POLICY "Training sessions insert policy"
  ON public.training_sessions FOR INSERT
  WITH CHECK (
    public.is_coach()
    OR athlete_id IN (SELECT id FROM public.athletes WHERE user_id = auth.uid())
  );

-- --- VIDEO ANALYSIS CARDS POLICIES ---
DROP POLICY IF EXISTS "Video cards select policy" ON public.video_analysis_cards;
CREATE POLICY "Video cards select policy"
  ON public.video_analysis_cards FOR SELECT
  USING (
    public.is_coach()
    OR athlete_id IN (
      SELECT id FROM public.athletes WHERE user_id = auth.uid() OR parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Video cards insert policy" ON public.video_analysis_cards;
CREATE POLICY "Video cards insert policy"
  ON public.video_analysis_cards FOR INSERT
  WITH CHECK (
    public.is_coach()
    OR athlete_id IN (SELECT id FROM public.athletes WHERE user_id = auth.uid())
  );

-- --- MATCHES & MATCH EVENTS POLICIES ---
DROP POLICY IF EXISTS "Matches read policy" ON public.matches;
CREATE POLICY "Matches read policy"
  ON public.matches FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Matches write policy" ON public.matches;
CREATE POLICY "Matches write policy"
  ON public.matches FOR ALL
  USING (public.is_coach());

DROP POLICY IF EXISTS "Match events read policy" ON public.match_events;
CREATE POLICY "Match events read policy"
  ON public.match_events FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Match events write policy" ON public.match_events;
CREATE POLICY "Match events write policy"
  ON public.match_events FOR ALL
  USING (public.is_coach());

-- --- PRO PAYMENTS LEDGER POLICIES ---
DROP POLICY IF EXISTS "Ledger select policy" ON public.pro_payments_ledger;
CREATE POLICY "Ledger select policy"
  ON public.pro_payments_ledger FOR SELECT
  USING (
    public.is_coach()
    OR profile_id = auth.uid()
    OR athlete_id IN (
      SELECT id FROM public.athletes WHERE user_id = auth.uid() OR parent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Ledger insert policy" ON public.pro_payments_ledger;
CREATE POLICY "Ledger insert policy"
  ON public.pro_payments_ledger FOR INSERT
  WITH CHECK (public.is_coach());
