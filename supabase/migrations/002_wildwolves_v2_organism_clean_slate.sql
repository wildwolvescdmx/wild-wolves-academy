-- ============================================================================
-- WILD WOLVES CDMX (CARMEN SERDÁN OS) — ARCHITECTURAL REBUILD v2.0
-- Idempotent Clean-Slate Migration: 4 Roles + 2 Lanes + 7 Organs DB Spine
-- File: supabase/migrations/002_wildwolves_v2_organism_clean_slate.sql
-- ============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUMS (Safe creation)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ww_role_enum') THEN
        CREATE TYPE ww_role_enum AS ENUM (
            'owner_admin',
            'coach',
            'club_athlete',
            'external_athlete',
            'external_coach',
            'parent'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ww_lane_enum') THEN
        CREATE TYPE ww_lane_enum AS ENUM (
            'wild_wolves_club',
            'external_public'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ww_plan_tier_enum') THEN
        CREATE TYPE ww_plan_tier_enum AS ENUM (
            'free',
            'trial',
            'pro'
        );
    END IF;
END $$;

-- 3. CLEAN-SLATE WIPE OF HARDCODED / MOCK DATA (PRESERVING REAL AUTH USERS)
-- Safely truncate or wipe demo records from existing tables
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'training_sessions') THEN
        TRUNCATE TABLE training_sessions CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'video_analysis_cards') THEN
        TRUNCATE TABLE video_analysis_cards CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'match_events') THEN
        TRUNCATE TABLE match_events CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'matches') THEN
        TRUNCATE TABLE matches CASCADE;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'athletes') THEN
        -- Remove hardcoded/seed demo athletes (e.g., Mateo, Santiago, etc.)
        DELETE FROM athletes WHERE full_name ILIKE '%Mateo%' OR full_name ILIKE '%Santiago%' OR id::text LIKE 'ww-juv-%';
    END IF;
END $$;

-- 4. TABLE: profiles (4-Role & 2-Lane User Master)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'club_athlete' CHECK (role IN ('owner_admin', 'coach', 'club_athlete', 'external_athlete', 'external_coach', 'parent')),
    lane TEXT NOT NULL DEFAULT 'wild_wolves_club' CHECK (lane IN ('wild_wolves_club', 'external_public')),
    referred_by_code TEXT,
    plan_tier TEXT NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'trial', 'pro')),
    trial_started_at TIMESTAMPTZ,
    trial_ai_uses_remaining INTEGER NOT NULL DEFAULT 5,
    pro_expires_at TIMESTAMPTZ,
    linked_athlete_ids UUID[] DEFAULT '{}'::UUID[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Ensure columns exist in case table was created previously
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'club_athlete';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS lane TEXT NOT NULL DEFAULT 'wild_wolves_club';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS referred_by_code TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan_tier TEXT NOT NULL DEFAULT 'free';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS trial_started_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS trial_ai_uses_remaining INTEGER NOT NULL DEFAULT 5;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pro_expires_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS linked_athlete_ids UUID[] DEFAULT '{}'::UUID[];

-- 5. PROMOTE OWNER ACCOUNT AUTOMATICALLY (Ricardo Sánchez)
-- If Ricardo's user exists or upon sign-in, gets owner_admin role
UPDATE public.profiles 
SET role = 'owner_admin', lane = 'wild_wolves_club', plan_tier = 'pro'
WHERE email ILIKE '%ricardo%' OR full_name ILIKE '%Ricardo Sánchez%';

-- 6. TABLE: athletes (Full Athletic DNA & Biomechanics)
CREATE TABLE IF NOT EXISTS public.athletes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    jersey_number INTEGER,
    lane TEXT NOT NULL DEFAULT 'wild_wolves_club' CHECK (lane IN ('wild_wolves_club', 'external_public')),
    gender TEXT NOT NULL DEFAULT 'varonil' CHECK (gender IN ('varonil', 'femenil')),
    age_group TEXT NOT NULL DEFAULT '13-15' CHECK (age_group IN ('6-9', '10-12', '13-15', '16-18', 'libre')),
    height_cm NUMERIC(5,2) NOT NULL DEFAULT 165.0,
    weight_kg NUMERIC(5,2),
    ball_size INTEGER NOT NULL DEFAULT 7 CHECK (ball_size IN (5, 6, 7)),
    dominant_hand TEXT NOT NULL DEFAULT 'right' CHECK (dominant_hand IN ('right', 'left', 'ambidextrous')),
    shot_motion TEXT NOT NULL DEFAULT 'one_motion' CHECK (shot_motion IN ('one_motion', 'two_motion')),
    jump_style TEXT NOT NULL DEFAULT 'two_foot' CHECK (jump_style IN ('one_foot', 'two_foot', 'hybrid')),
    training_frequency TEXT NOT NULL DEFAULT 'daily_5_6' CHECK (training_frequency IN ('daily_5_6', 'twice_weekly_2')),
    training_environment TEXT NOT NULL DEFAULT 'calisthenics' CHECK (training_environment IN ('home', 'calisthenics', 'gym')),
    physical_tier INTEGER NOT NULL DEFAULT 1 CHECK (physical_tier BETWEEN 0 AND 8),
    favorite_idol_id TEXT DEFAULT 'Curry',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS lane TEXT NOT NULL DEFAULT 'wild_wolves_club';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS dominant_hand TEXT NOT NULL DEFAULT 'right';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS shot_motion TEXT NOT NULL DEFAULT 'one_motion';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS jump_style TEXT NOT NULL DEFAULT 'two_foot';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS training_frequency TEXT NOT NULL DEFAULT 'daily_5_6';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS training_environment TEXT NOT NULL DEFAULT 'calisthenics';
ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS physical_tier INTEGER NOT NULL DEFAULT 1;

-- 7. TABLE: baseline_tests_immutable (Day-1 & Periodic Immutable Evaluations)
CREATE TABLE IF NOT EXISTS public.baseline_tests_immutable (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
    test_type TEXT NOT NULL CHECK (test_type IN ('day_1_initial', 'day_15_check', 'day_30_delta', 'quarterly')),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    vertical_jump_cm NUMERIC(5,2) NOT NULL DEFAULT 0.0,
    hang_time_ms NUMERIC(6,1) NOT NULL DEFAULT 0.0,
    broad_jump_cm NUMERIC(5,2) DEFAULT 0.0,
    shuttle_sprint_sec NUMERIC(5,2) DEFAULT 0.0,
    pushups_1min INTEGER DEFAULT 0,
    pullups_reps INTEGER DEFAULT 0,
    plank_sec INTEGER DEFAULT 0,
    shooting_55_pct NUMERIC(5,2) DEFAULT 0.0,
    shot_release_angle_deg NUMERIC(5,2) DEFAULT 0.0,
    is_baseline_locked BOOLEAN NOT NULL DEFAULT true,
    recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Immutable Trigger on baseline_tests_immutable: Prevents updating locked records
CREATE OR REPLACE FUNCTION public.prevent_immutable_baseline_update()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.is_baseline_locked = true THEN
        RAISE EXCEPTION 'Evaluación base inmutable: los registros locked no pueden ser sobreescritos ni modificados.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_baseline_update ON public.baseline_tests_immutable;
CREATE TRIGGER trg_prevent_baseline_update
BEFORE UPDATE ON public.baseline_tests_immutable
FOR EACH ROW
EXECUTE FUNCTION public.prevent_immutable_baseline_update();

-- 8. TABLE: finances_ledger (Owner-Only Master Financial Control)
CREATE TABLE IF NOT EXISTS public.finances_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category TEXT NOT NULL CHECK (category IN ('session_fee', 'pro_club', 'pro_external', 'equipment', 'court_rent', 'other')),
    method TEXT NOT NULL DEFAULT 'efectivo' CHECK (method IN ('efectivo', 'spei', 'tarjeta')),
    amount_mxn NUMERIC(10,2) NOT NULL CHECK (amount_mxn >= 0),
    athlete_id UUID REFERENCES public.athletes(id) ON DELETE SET NULL,
    notes TEXT,
    recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 9. TABLE: attendance_records (Club Daily Roster & Payments)
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
    session_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'late', 'absent')),
    session_fee_paid BOOLEAN NOT NULL DEFAULT false,
    session_fee_amount NUMERIC(6,2) DEFAULT 50.00,
    recorded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    UNIQUE(athlete_id, session_date)
);

-- 10. TABLE: custom_exercises_catalog (Dynamic Exercise Progression)
CREATE TABLE IF NOT EXISTS public.custom_exercises_catalog (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    world TEXT NOT NULL CHECK (world IN ('basketball', 'physical')),
    category_code TEXT NOT NULL,
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    manual_tontos_steps JSONB NOT NULL DEFAULT '[]'::JSONB,
    common_mistake_fix TEXT NOT NULL DEFAULT '',
    environment TEXT NOT NULL DEFAULT 'any' CHECK (environment IN ('home', 'calisthenics', 'gym', 'court', 'any')),
    min_tier INTEGER NOT NULL DEFAULT 0 CHECK (min_tier BETWEEN 0 AND 8),
    is_pro_only BOOLEAN NOT NULL DEFAULT false,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 11. TABLE: external_leads (Funnel de Conversión para Ricardo Sánchez)
CREATE TABLE IF NOT EXISTS public.external_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    referred_by_athlete_id UUID REFERENCES public.athletes(id) ON DELETE SET NULL,
    lead_source TEXT NOT NULL DEFAULT 'share_link',
    interest_summary TEXT,
    trial_uses_count INTEGER DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'converted', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 12. HELPER FUNCTIONS FOR STRICT RLS
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'owner_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_coach()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('owner_admin', 'coach')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.baseline_tests_immutable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finances_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_exercises_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_leads ENABLE ROW LEVEL SECURITY;

-- Profiles: Own profile or Owner read all
DROP POLICY IF EXISTS "profiles_self_and_owner" ON public.profiles;
CREATE POLICY "profiles_self_and_owner" ON public.profiles
    FOR ALL USING (id = auth.uid() OR public.is_owner());

-- Athletes: 
-- Owner has full access
-- Coach has full access to 'wild_wolves_club'
-- Athletes have access to their own user_id record
-- Parents have access if athlete.id = ANY(profiles.linked_athlete_ids)
DROP POLICY IF EXISTS "athletes_access_policy" ON public.athletes;
CREATE POLICY "athletes_access_policy" ON public.athletes
    FOR ALL USING (
        public.is_owner()
        OR (public.is_coach() AND lane = 'wild_wolves_club')
        OR user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND athletes.id = ANY(linked_athlete_ids)
        )
    );

-- Baseline Tests:
-- Owner / Coach can insert and read
-- Athletes can read their own
DROP POLICY IF EXISTS "baseline_tests_policy" ON public.baseline_tests_immutable;
CREATE POLICY "baseline_tests_policy" ON public.baseline_tests_immutable
    FOR ALL USING (
        public.is_owner()
        OR public.is_coach()
        OR EXISTS (
            SELECT 1 FROM public.athletes
            WHERE athletes.id = baseline_tests_immutable.athlete_id AND (
                athletes.user_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM public.profiles
                    WHERE id = auth.uid() AND athletes.id = ANY(linked_athlete_ids)
                )
            )
        )
    );

-- Finances Ledger: 100% STRICT OWNER ONLY (Coaches have ZERO visibility)
DROP POLICY IF EXISTS "finances_owner_only" ON public.finances_ledger;
CREATE POLICY "finances_owner_only" ON public.finances_ledger
    FOR ALL USING (public.is_owner());

-- Attendance Records:
-- Owner & Coach can manage
-- Athletes / Parents can view their own
DROP POLICY IF EXISTS "attendance_access_policy" ON public.attendance_records;
CREATE POLICY "attendance_access_policy" ON public.attendance_records
    FOR ALL USING (
        public.is_coach()
        OR EXISTS (
            SELECT 1 FROM public.athletes
            WHERE athletes.id = attendance_records.athlete_id AND (
                athletes.user_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM public.profiles
                    WHERE id = auth.uid() AND athletes.id = ANY(linked_athlete_ids)
                )
            )
        )
    );

-- Custom Exercises: Read by all authenticated; write by Owner/Coach
DROP POLICY IF EXISTS "catalog_read_all" ON public.custom_exercises_catalog;
CREATE POLICY "catalog_read_all" ON public.custom_exercises_catalog
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "catalog_write_coach" ON public.custom_exercises_catalog;
CREATE POLICY "catalog_write_coach" ON public.custom_exercises_catalog
    FOR ALL USING (public.is_coach());

-- External Leads: Owner has full access; anonymous/auth users can insert new lead
DROP POLICY IF EXISTS "leads_owner_read" ON public.external_leads;
CREATE POLICY "leads_owner_read" ON public.external_leads
    FOR SELECT USING (public.is_owner());

DROP POLICY IF EXISTS "leads_insert_any" ON public.external_leads;
CREATE POLICY "leads_insert_any" ON public.external_leads
    FOR INSERT WITH CHECK (true);
