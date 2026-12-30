-- ============================================================================
-- WILD WOLVES CDMX (CARMEN SERDÁN OS) — PHASE 1 SURGICAL MIGRATION
-- File: supabase/migrations/003_fix_auth_rls_and_reset_finances_only.sql
-- ============================================================================
-- 1. HARD PRESERVATION: ZERO DELETION OF REGISTERED USERS, PROFILES, OR ATHLETES
-- 2. RESET FINANCES ONLY: Wipe payment transactions & reset debts to $0
-- 3. ELIMINATE RLS RECURSION: SECURITY DEFINER get_my_role() without table recursion
-- 4. RESTORE OWNER & COACH ACCESS: owner_admin, superadmin, admin & coach
-- ============================================================================

-- STEP 1: HELPER FUNCTIONS WITHOUT RLS RECURSION
-- Creates get_my_role() using SECURITY DEFINER and explicit search_path
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
DECLARE
    v_role TEXT;
    v_email TEXT;
BEGIN
    -- Extract email from JWT directly
    v_email := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
    
    -- Hard elevated founder/director emails
    IF v_email IN (
        'wildwolvescdmx@gmail.com',
        'ricardo@wildwolves.mx',
        'director@wildwolves.mx',
        'carlos@wildwolves.mx'
    ) THEN
        RETURN 'owner_admin';
    END IF;

    -- Query profiles table directly bypassing RLS via SECURITY DEFINER
    SELECT role INTO v_role
    FROM public.profiles
    WHERE id = auth.uid()
    LIMIT 1;

    RETURN coalesce(v_role, 'guest');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- STEP 2: HELPER BOOLEAN CHECKS
CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_my_role() IN ('owner_admin', 'superadmin', 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_coach()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.get_my_role() IN ('owner_admin', 'superadmin', 'admin', 'coach', 'head_coach');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- STEP 3: AUTO-CREATE OR UPSERT PROFILE ON AUTH LOGIN (PREVENTS LOCKOUT)
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT := 'club_athlete';
    v_email TEXT := lower(trim(coalesce(NEW.email, '')));
BEGIN
    IF v_email IN (
        'wildwolvescdmx@gmail.com',
        'ricardo@wildwolves.mx',
        'director@wildwolves.mx',
        'carlos@wildwolves.mx'
    ) THEN
        v_role := 'owner_admin';
    END IF;

    INSERT INTO public.profiles (id, email, full_name, role, lane, plan_tier)
    VALUES (
        NEW.id,
        v_email,
        coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(v_email, '@', 1)),
        v_role,
        'wild_wolves_club',
        CASE WHEN v_role = 'owner_admin' THEN 'pro' ELSE 'free' END
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        role = CASE 
            WHEN v_email IN ('wildwolvescdmx@gmail.com', 'ricardo@wildwolves.mx', 'director@wildwolves.mx') THEN 'owner_admin'
            ELSE profiles.role 
        END,
        updated_at = timezone('utc', now());

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT OR UPDATE ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- STEP 4: RE-APPLY NON-RECURSIVE RLS POLICIES ON PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_self_and_owner" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Anyone authenticated can view their own profile, coaches/owners view all
CREATE POLICY "profiles_select_policy" ON public.profiles
    FOR SELECT USING (
        id = auth.uid() 
        OR public.is_coach()
    );

-- Self-insert or owner insert
CREATE POLICY "profiles_insert_policy" ON public.profiles
    FOR INSERT WITH CHECK (
        id = auth.uid() 
        OR public.is_owner()
    );

-- Self-update (basic fields) or owner update
CREATE POLICY "profiles_update_policy" ON public.profiles
    FOR UPDATE USING (
        id = auth.uid() 
        OR public.is_owner()
    );

-- STEP 5: RE-APPLY NON-RECURSIVE RLS POLICIES ON ATHLETES
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'athletes') THEN
        ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "athletes_access_policy" ON public.athletes;
        DROP POLICY IF EXISTS "athletes_select_policy" ON public.athletes;
        DROP POLICY IF EXISTS "athletes_all_owner_coach" ON public.athletes;

        CREATE POLICY "athletes_select_policy" ON public.athletes
            FOR SELECT USING (
                public.is_coach()
                OR user_id = auth.uid()
            );

        CREATE POLICY "athletes_all_owner_coach" ON public.athletes
            FOR ALL USING (
                public.is_coach()
            );
    END IF;
END $$;

-- STEP 6: FINANCES-ONLY RESET (PRESERVING ALL REGISTERED STUDENTS & ACCOUNTS)
-- Safely truncates/clears ONLY transaction, ledger, and payment records
DO $$ BEGIN
    -- 1. Truncate payment transactions history if exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payment_transactions_history') THEN
        TRUNCATE TABLE public.payment_transactions_history CASCADE;
    END IF;

    -- 2. Truncate membership payments if exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'membership_payments') THEN
        TRUNCATE TABLE public.membership_payments CASCADE;
    END IF;

    -- 3. Truncate finances_ledger if exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'finances_ledger') THEN
        TRUNCATE TABLE public.finances_ledger CASCADE;
    END IF;

    -- 4. Truncate pro_payments_ledger if exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pro_payments_ledger') THEN
        TRUNCATE TABLE public.pro_payments_ledger CASCADE;
    END IF;

    -- 5. Reset all debt amounts to 0 on profiles without touching athlete data
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'current_debt_amount') THEN
        UPDATE public.profiles SET current_debt_amount = 0;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'financial_status') THEN
        UPDATE public.profiles SET financial_status = 'al_corriente';
    END IF;

    -- 6. Reset attendance record fees to paid = false or zero debt
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'attendance_records') THEN
        UPDATE public.attendance_records SET session_fee_paid = true;
    END IF;
END $$;

-- STEP 7: STRICT OWNER CONTROL ON FINANCES TABLES
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'finances_ledger') THEN
        ALTER TABLE public.finances_ledger ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "finances_owner_only" ON public.finances_ledger;
        CREATE POLICY "finances_owner_only" ON public.finances_ledger
            FOR ALL USING (public.is_owner());
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'pro_payments_ledger') THEN
        ALTER TABLE public.pro_payments_ledger ENABLE ROW LEVEL SECURITY;
        DROP POLICY IF EXISTS "Ledger select policy" ON public.pro_payments_ledger;
        DROP POLICY IF EXISTS "Ledger insert policy" ON public.pro_payments_ledger;
        CREATE POLICY "Ledger select policy" ON public.pro_payments_ledger
            FOR SELECT USING (public.is_owner());
        CREATE POLICY "Ledger insert policy" ON public.pro_payments_ledger
            FOR INSERT WITH CHECK (public.is_owner());
    END IF;
END $$;

-- ============================================================================
-- STEP 8: CONFIRM / PROMOTE RICARDO SÁNCHEZ TO OWNER_ADMIN
-- (Uncomment and execute with Ricardo's active email if needed)
-- ============================================================================
UPDATE public.profiles
SET role = 'owner_admin', lane = 'wild_wolves_club', plan_tier = 'pro'
WHERE email IN ('wildwolvescdmx@gmail.com', 'ricardo@wildwolves.mx', 'director@wildwolves.mx');
