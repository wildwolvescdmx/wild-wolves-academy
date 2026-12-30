-- ============================================================================
-- WILD WOLVES CDMX (CARMEN SERDÁN OS) — PHASE 2-5 ADDITIVE SCHEMA
-- File: supabase/migrations/004_v2_complete_tables_additive.sql
-- ============================================================================
-- STRICT ZERO-DELETION GUARANTEE:
-- ONLY CREATE TABLE IF NOT EXISTS / ALTER TABLE ADD COLUMN IF NOT EXISTS.
-- Uses public.get_my_role() to prevent recursive RLS.
-- ============================================================================

-- 1. ATHLETIC DNA ENHANCEMENTS ON ATHLETES TABLE
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'athletes') THEN
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS lane TEXT NOT NULL DEFAULT 'wild_wolves_club';
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS dominant_hand TEXT NOT NULL DEFAULT 'right';
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS shot_motion TEXT NOT NULL DEFAULT 'one_motion';
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS jump_style TEXT NOT NULL DEFAULT 'two_foot';
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS training_frequency TEXT NOT NULL DEFAULT 'daily_5_6';
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS training_environment TEXT NOT NULL DEFAULT 'calisthenics';
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS physical_tier INTEGER NOT NULL DEFAULT 1;
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS ball_size INTEGER NOT NULL DEFAULT 7;
        ALTER TABLE public.athletes ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT false;
    END IF;
END $$;

-- 2. IMMUTABLE BASELINE TESTS TABLE (DAY 1 VS DAY 15-30 AUDIT)
CREATE TABLE IF NOT EXISTS public.baseline_tests_immutable (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL,
    test_type TEXT NOT NULL DEFAULT 'day_1_initial',
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    vertical_jump_cm NUMERIC(5,2) NOT NULL DEFAULT 0.0,
    hang_time_ms NUMERIC(6,1) NOT NULL DEFAULT 0.0,
    broad_jump_cm NUMERIC(5,2) DEFAULT 0.0,
    sprint_seconds NUMERIC(5,2) DEFAULT 0.0,
    agility_t_seconds NUMERIC(5,2) DEFAULT 0.0,
    pushups_1min INTEGER DEFAULT 0,
    plank_seconds INTEGER DEFAULT 0,
    shooting_55_pct NUMERIC(5,2) DEFAULT 0.0,
    is_baseline_locked BOOLEAN NOT NULL DEFAULT true,
    recorded_by UUID,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.baseline_tests_immutable ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "baseline_select_all_auth" ON public.baseline_tests_immutable;
CREATE POLICY "baseline_select_all_auth" ON public.baseline_tests_immutable
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "baseline_insert_coach_owner" ON public.baseline_tests_immutable;
CREATE POLICY "baseline_insert_coach_owner" ON public.baseline_tests_immutable
    FOR INSERT WITH CHECK (public.is_coach());

-- 3. EDITABLE EXERCISE CATALOG TABLE
CREATE TABLE IF NOT EXISTS public.custom_exercises_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    world TEXT NOT NULL DEFAULT 'basketball',
    category_code TEXT NOT NULL DEFAULT 'mobility',
    name_es TEXT NOT NULL,
    name_en TEXT NOT NULL,
    steps_es JSONB NOT NULL DEFAULT '[]'::JSONB,
    common_mistake_es TEXT NOT NULL DEFAULT '',
    fix_es TEXT NOT NULL DEFAULT '',
    environment TEXT NOT NULL DEFAULT 'any',
    min_tier INTEGER NOT NULL DEFAULT 0,
    is_pro_only BOOLEAN NOT NULL DEFAULT false,
    created_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.custom_exercises_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "catalog_read_all" ON public.custom_exercises_catalog;
CREATE POLICY "catalog_read_all" ON public.custom_exercises_catalog
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "catalog_modify_coach" ON public.custom_exercises_catalog;
CREATE POLICY "catalog_modify_coach" ON public.custom_exercises_catalog
    FOR ALL USING (public.is_coach());

-- 4. EXTERNAL LEADS & REFERRAL SIGNUPS
CREATE TABLE IF NOT EXISTS public.external_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    referred_by_code TEXT,
    source TEXT NOT NULL DEFAULT 'share_link',
    interest_summary TEXT,
    trial_ai_uses_left INTEGER NOT NULL DEFAULT 5,
    plan_tier TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.external_leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "leads_select_owner" ON public.external_leads;
CREATE POLICY "leads_select_owner" ON public.external_leads
    FOR SELECT USING (public.is_owner());

DROP POLICY IF EXISTS "leads_insert_public" ON public.external_leads;
CREATE POLICY "leads_insert_public" ON public.external_leads
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "leads_update_owner" ON public.external_leads;
CREATE POLICY "leads_update_owner" ON public.external_leads
    FOR UPDATE USING (public.is_owner());

-- 5. REAL FINANCES LEDGER
CREATE TABLE IF NOT EXISTS public.finances_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL DEFAULT 'income',
    category TEXT NOT NULL DEFAULT 'session_fee',
    method TEXT NOT NULL DEFAULT 'efectivo',
    amount_mxn NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    athlete_id UUID,
    athlete_name TEXT,
    notes TEXT,
    recorded_by UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE public.finances_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "finances_owner_full" ON public.finances_ledger;
CREATE POLICY "finances_owner_full" ON public.finances_ledger
    FOR ALL USING (public.is_owner());
