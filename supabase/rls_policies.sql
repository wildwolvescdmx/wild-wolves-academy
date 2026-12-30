-- ==============================================================================
-- WILD WOLVES BASKETBALL ACADEMY OS — ROW LEVEL SECURITY (RLS) POLICIES
-- File: supabase/rls_policies.sql
-- Sistema Inmunológico: Strict Multi-Role Isolation, Guardian Protection,
-- Athlete PII Confidentiality & Role Elevation Restrictions.
-- ==============================================================================

-- ──────────────────────────────────────────────────────────────────────────────
-- 1. ENABLE ROW LEVEL SECURITY ACROSS ALL TABLES
-- ──────────────────────────────────────────────────────────────────────────────
ALTER TABLE IF EXISTS public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.daily_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payment_transactions_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.membership_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.detailed_test_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.basketball_skills_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.physical_training_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.student_earned_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.attendance_commitments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.prospect_athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.operational_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.security_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_usage_limits ENABLE ROW LEVEL SECURITY;

-- ──────────────────────────────────────────────────────────────────────────────
-- 2. SECURITY DEFINER HELPER FUNCTIONS (Prevent Infinite Recursion in RLS)
-- ──────────────────────────────────────────────────────────────────────────────

-- Check if current authenticated user is Master HQ / SuperAdmin
CREATE OR REPLACE FUNCTION public.fn_is_master_hq()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND (
        role IN ('superadmin', 'master_hq')
        OR email IN ('wildwolvescdmx@gmail.com', 'ricardo@wildwolves.mx', 'director@wildwolves.mx')
      )
  );
$$;

-- Check if current authenticated user is Coach or Master HQ
CREATE OR REPLACE FUNCTION public.fn_is_coach_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND (
        role IN ('coach', 'head_coach', 'superadmin', 'master_hq', 'admin', 'director')
        OR email IN ('wildwolvescdmx@gmail.com', 'ricardo@wildwolves.mx', 'director@wildwolves.mx')
      )
  );
$$;

-- Check if current authenticated user is Guardian of target student
CREATE OR REPLACE FUNCTION public.fn_is_guardian_of(p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND (
        linked_student_id = p_student_id
        OR (role IN ('guardian', 'parent') AND linked_student_id = p_student_id)
      )
  );
$$;

-- ──────────────────────────────────────────────────────────────────────────────
-- 3. PROFILES TABLE POLICIES (Athlete Personal Data & Anti-Elevation)
-- ──────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "profiles_select_isolated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_coach_manage" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_guardian_isolation" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_coach_full_access" ON public.profiles;

-- SELECT: User sees own profile, Guardian sees their student, Coach/Admin sees all
CREATE POLICY "profiles_select_isolated"
ON public.profiles FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR public.fn_is_guardian_of(id)
  OR public.fn_is_coach_or_admin()
);

-- INSERT: User can create their initial profile during auth onboarding
CREATE POLICY "profiles_insert_own"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (
  id = auth.uid()
  OR public.fn_is_coach_or_admin()
);

-- UPDATE: Users can update their own data, but role elevation is restricted
CREATE POLICY "profiles_update_own"
ON public.profiles FOR UPDATE
TO authenticated
USING (
  id = auth.uid()
  OR public.fn_is_coach_or_admin()
)
WITH CHECK (
  -- Self-update cannot elevate role to superadmin/master_hq unless already Master HQ
  (
    id = auth.uid()
    AND (
      role NOT IN ('superadmin', 'master_hq')
      OR public.fn_is_master_hq()
    )
  )
  OR public.fn_is_coach_or_admin()
);

-- ──────────────────────────────────────────────────────────────────────────────
-- 4. ATTENDANCE & ATTENDANCE COMMITMENTS POLICIES
-- ──────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "daily_attendance_select_isolated" ON public.daily_attendance;
DROP POLICY IF EXISTS "daily_attendance_coach_manage" ON public.daily_attendance;
DROP POLICY IF EXISTS "daily_attendance_student_select" ON public.daily_attendance;

CREATE POLICY "daily_attendance_select_isolated"
ON public.daily_attendance FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "daily_attendance_coach_manage"
ON public.daily_attendance FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- Attendance Commitments
DROP POLICY IF EXISTS "commitments_select_isolated" ON public.attendance_commitments;
DROP POLICY IF EXISTS "commitments_manage" ON public.attendance_commitments;

CREATE POLICY "commitments_select_isolated"
ON public.attendance_commitments FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.fn_is_guardian_of(user_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "commitments_manage"
ON public.attendance_commitments FOR ALL
TO authenticated
USING (
  user_id = auth.uid()
  OR public.fn_is_coach_or_admin()
)
WITH CHECK (
  user_id = auth.uid()
  OR public.fn_is_coach_or_admin()
);

-- ──────────────────────────────────────────────────────────────────────────────
-- 5. FINANCIAL TRANSACTIONS & TUITION LEDGER POLICIES
-- ──────────────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "payments_history_select_isolated" ON public.payment_transactions_history;
DROP POLICY IF EXISTS "payments_history_coach_manage" ON public.payment_transactions_history;

CREATE POLICY "payments_history_select_isolated"
ON public.payment_transactions_history FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "payments_history_coach_manage"
ON public.payment_transactions_history FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- Membership Payments
DROP POLICY IF EXISTS "membership_payments_select_isolated" ON public.membership_payments;
DROP POLICY IF EXISTS "membership_payments_coach_manage" ON public.membership_payments;
DROP POLICY IF EXISTS "membership_payments_student_select" ON public.membership_payments;

CREATE POLICY "membership_payments_select_isolated"
ON public.membership_payments FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "membership_payments_coach_manage"
ON public.membership_payments FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- Operational Expenses (Búnker Only — Head Coach / Master HQ)
DROP POLICY IF EXISTS "operational_expenses_isolated" ON public.operational_expenses;

CREATE POLICY "operational_expenses_isolated"
ON public.operational_expenses FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- ──────────────────────────────────────────────────────────────────────────────
-- 6. SPORTS TEST DAYS, SHOT SCIENCE & BIOMECHANICS POLICIES
-- ──────────────────────────────────────────────────────────────────────────────
-- Detailed Test Records
DROP POLICY IF EXISTS "detailed_test_records_select_isolated" ON public.detailed_test_records;
DROP POLICY IF EXISTS "detailed_test_records_coach_manage" ON public.detailed_test_records;
DROP POLICY IF EXISTS "detailed_test_records_isolation" ON public.detailed_test_records;
DROP POLICY IF EXISTS "detailed_test_records_coach" ON public.detailed_test_records;
DROP POLICY IF EXISTS "detailed_test_records_student_select" ON public.detailed_test_records;

CREATE POLICY "detailed_test_records_select_isolated"
ON public.detailed_test_records FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "detailed_test_records_coach_manage"
ON public.detailed_test_records FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- Basketball Skills Logs (14 Zones, eFG%, Shot Science)
DROP POLICY IF EXISTS "basketball_skills_logs_select_isolated" ON public.basketball_skills_logs;
DROP POLICY IF EXISTS "basketball_skills_logs_manage" ON public.basketball_skills_logs;
DROP POLICY IF EXISTS "basketball_skills_logs_isolation" ON public.basketball_skills_logs;

CREATE POLICY "basketball_skills_logs_select_isolated"
ON public.basketball_skills_logs FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "basketball_skills_logs_manage"
ON public.basketball_skills_logs FOR ALL
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_coach_or_admin()
)
WITH CHECK (
  student_id = auth.uid()
  OR public.fn_is_coach_or_admin()
);

-- Physical Training Logs (Cardio, HIIT Jump Rope, Biomechanics)
DROP POLICY IF EXISTS "physical_training_logs_select_isolated" ON public.physical_training_logs;
DROP POLICY IF EXISTS "physical_training_logs_manage" ON public.physical_training_logs;

CREATE POLICY "physical_training_logs_select_isolated"
ON public.physical_training_logs FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "physical_training_logs_manage"
ON public.physical_training_logs FOR ALL
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_coach_or_admin()
)
WITH CHECK (
  student_id = auth.uid()
  OR public.fn_is_coach_or_admin()
);

-- Student Earned Badges
DROP POLICY IF EXISTS "student_badges_select_isolated" ON public.student_earned_badges;
DROP POLICY IF EXISTS "student_badges_coach_manage" ON public.student_earned_badges;

CREATE POLICY "student_badges_select_isolated"
ON public.student_earned_badges FOR SELECT
TO authenticated
USING (
  student_id = auth.uid()
  OR public.fn_is_guardian_of(student_id)
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "student_badges_coach_manage"
ON public.student_earned_badges FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- ──────────────────────────────────────────────────────────────────────────────
-- 7. AUDIT LOGS & AI LIMITS POLICIES
-- ──────────────────────────────────────────────────────────────────────────────
-- Security Audit Logs (Búnker HQ Only)
DROP POLICY IF EXISTS "security_audit_logs_select" ON public.security_audit_logs;
DROP POLICY IF EXISTS "security_audit_logs_insert" ON public.security_audit_logs;

CREATE POLICY "security_audit_logs_select"
ON public.security_audit_logs FOR SELECT
TO authenticated
USING (public.fn_is_coach_or_admin());

CREATE POLICY "security_audit_logs_insert"
ON public.security_audit_logs FOR INSERT
TO authenticated
WITH CHECK (true); -- System and Centinela can log security events

-- AI Usage Limits (Quotas & Pro Tiers)
DROP POLICY IF EXISTS "ai_usage_limits_select" ON public.ai_usage_limits;
DROP POLICY IF EXISTS "ai_usage_limits_manage" ON public.ai_usage_limits;

CREATE POLICY "ai_usage_limits_select"
ON public.ai_usage_limits FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.fn_is_coach_or_admin()
);

CREATE POLICY "ai_usage_limits_manage"
ON public.ai_usage_limits FOR ALL
TO authenticated
USING (public.fn_is_coach_or_admin())
WITH CHECK (public.fn_is_coach_or_admin());

-- ──────────────────────────────────────────────────────────────────────────────
-- 8. RELOAD POSTGREST SCHEMA CACHE
-- ──────────────────────────────────────────────────────────────────────────────
NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
