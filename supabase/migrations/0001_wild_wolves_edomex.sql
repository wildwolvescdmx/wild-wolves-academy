-- ============================================================================
-- WILD WOLVES EDOMEX (Generación 2027) — Migración Inicial Limpia
-- Archivo: supabase/migrations/0001_wild_wolves_edomex.sql
-- Enfoque: 100% Baloncesto ($40 MXN/clase = $480 MXN/mes, 12 clases L/M/V)
-- Multi-sede, Tienda Oficial (apagada), Evaluaciones y Switches de 1 clic
-- ============================================================================

-- 1. TIPOS ENUM
create type public.app_role as enum ('owner', 'coach', 'guardian', 'student');
create type public.gender_branch as enum ('mixta', 'varonil', 'femenil');
create type public.payment_status as enum ('pending', 'under_review', 'paid', 'overdue', 'waived');
create type public.weather_status as enum ('ok', 'rain_rescheduled', 'cancelled');
create type public.store_category as enum ('uniforme', 'balon', 'paracaidas', 'polainas', 'accesorio');
create type public.order_status as enum ('pending', 'paid', 'ready_at_court', 'delivered', 'cancelled');

-- 2. CONFIGURACIÓN GLOBAL E INTERRUPTORES DE 1 CLIC (app_settings)
create table public.app_settings (
  key text primary key,
  enabled boolean not null default false,
  label text not null,
  description text,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, enabled, label, description) values
  ('store_enabled', false, 'Tienda Oficial', 'Muestra /tienda, carrito y pedidos (uniformes, balones #5/#6/#7, paracaídas, polainas).'),
  ('multi_sede_enabled', false, 'Múltiples Sedes', 'Muestra selector y directorio público /sedes además de Sede El Tenayo.'),
  ('progress_enabled', true, 'Resultados de Avance', 'Muestra gráficas y comparativas de salto, velocidad, tiro y evaluaciones mensuales.'),
  ('wellness_enabled', false, 'Bienestar / Quiro y Masaje', 'Habilita solicitud de citas opcionales de quiropráctica y masaje fuera del mensaje principal.'),
  ('public_registration_enabled', true, 'Auto-registro público', 'Permite crear cuentas nuevas (Alumno o Tutor) desde /login.');

-- 3. SEDES (branches)
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  address text not null,
  reference text,
  city text not null default 'Tlalnepantla de Baz, Edo. Méx.',
  is_outdoor boolean not null default true,
  maps_url text,
  whatsapp text not null default '525522427769',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.branches (slug, name, address, reference, is_outdoor, active) values
  ('el-tenayo', 'Sede El Tenayo', 'Av. Alfredo del Mazo Vélez, C.P. 54140, El Tenayo', 'Canchas junto a Clínica Veterinaria "Huellitas" (DIF)', true, true);

-- 4. CATÁLOGO OFICIAL DE CATEGORÍAS (México / ADEMEBA)
create table public.categories (
  code text primary key,
  name text not null,
  min_age int not null,
  max_age int,
  ball_size text not null,
  allows_mixed boolean not null default false,
  sort_order int not null default 0
);

insert into public.categories (code, name, min_age, max_age, ball_size, allows_mixed, sort_order) values
  ('CHUPON', 'Chupón / Iniciación', 6, 7, '#5', true, 1),
  ('MICRO', 'Micro', 8, 9, '#5', true, 2),
  ('INFANTIL_U11', 'Infantil / Mini (U11)', 10, 11, '#5', false, 3),
  ('PASARELA_U13', 'Pasarela (U13)', 12, 13, '#6', false, 4),
  ('CADETES_U15', 'Cadetes (U15)', 14, 15, '#6/#7', false, 5),
  ('JUVENIL_U17', 'Juvenil (U17)', 16, 17, '#6/#7', false, 6),
  ('JUVENIL_SUP_U19', 'Juvenil Superior (U19)', 18, 19, '#6/#7', false, 7),
  ('SUB21', 'Sub-21 / Universitaria', 20, 21, '#6/#7', false, 8),
  ('LIBRE', 'Libre (Adultos)', 20, 38, '#6/#7', false, 9),
  ('MASTER_39', 'Máster / Veteranos (39+)', 39, null, '#6/#7', false, 10);

-- 5. PERFILES Y ROLES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  matricula text unique,
  role public.app_role not null default 'student',
  full_name text not null,
  birth_date date,
  phone_whatsapp text,
  guardian_id uuid references public.profiles(id) on delete set null,
  emergency_contact text,
  blood_type text,
  medical_notes text,
  jersey_size text,
  has_own_ball boolean not null default false,
  photo_consent boolean not null default false,
  home_branch_id uuid references public.branches(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.coach_branches (
  coach_id uuid not null references public.profiles(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  primary key (coach_id, branch_id)
);

-- 6. GRUPOS Y MEMBRESÍAS
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  category_code text not null references public.categories(code),
  gender_branch public.gender_branch not null default 'mixta',
  schedule_days text not null default 'Lunes, Miércoles y Viernes',
  schedule_time text not null,
  coach_id uuid references public.profiles(id) on delete set null,
  max_capacity int not null default 15,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.group_memberships (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid not null references public.groups(id) on delete cascade,
  status text not null default 'trial' check (status in ('trial', 'active', 'paused')),
  joined_at date not null default current_date,
  unique (student_id, group_id)
);

-- 7. PLANES Y MENSUALIDADES ($40/clase = $480/mes)
create table public.plans (
  code text primary key,
  name text not null,
  price_mxn int not null,
  classes_per_month int not null,
  active boolean not null default true
);

insert into public.plans (code, name, price_mxn, classes_per_month, active) values
  ('DROP_IN', 'Clase Suelta', 60, 1, true),
  ('MENSUAL_12', 'Mensualidad Base (12 clases · $40 c/u)', 480, 12, true);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  plan_code text not null references public.plans(code) default 'MENSUAL_12',
  billing_month date not null,
  due_date date not null,
  family_discount_pct int not null default 0 check (family_discount_pct in (0, 10)),
  amount_due_mxn int not null default 480,
  status public.payment_status not null default 'pending',
  receipt_path text,
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- 8. SESIONES, ASISTENCIA Y EVALUACIONES DE AVANCE
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  session_date date not null,
  weather public.weather_status not null default 'ok',
  notes text,
  created_at timestamptz not null default now()
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  present boolean not null default false,
  brought_ball boolean not null default false,
  recorded_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid references public.profiles(id) on delete set null,
  eval_date date not null default current_date,
  vertical_jump_cm numeric(5,1),
  free_throws_made int check (free_throws_made >= 0 and free_throws_made <= 10),
  agility_seconds numeric(5,2),
  notes text,
  created_at timestamptz not null default now()
);

-- 9. TIENDA OFICIAL (apagada por defecto con app_settings.store_enabled = false)
create table public.store_products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  name text not null,
  category public.store_category not null,
  price_mxn int not null default 0,
  sizes jsonb not null default '[]'::jsonb,
  stock int not null default 0,
  image_path text,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

insert into public.store_products (sku, name, category, price_mxn, sizes, active) values
  ('WW-UNI-2027', 'Uniforme Oficial Wild Wolves EDOMEX (Jersey + Short)', 'uniforme', 0, '["6","8","10","12","14","CH","M","G","XG"]'::jsonb, false),
  ('WW-BAL-05', 'Balón de Básquetbol #5 (Infantil)', 'balon', 0, '["#5"]'::jsonb, false),
  ('WW-BAL-06', 'Balón de Básquetbol #6 (Femenil / Juvenil)', 'balon', 0, '["#6"]'::jsonb, false),
  ('WW-BAL-07', 'Balón de Básquetbol #7 (Varonil / Adultos)', 'balon', 0, '["#7"]'::jsonb, false),
  ('WW-PAR-RES', 'Paracaídas de Resistencia (Velocidad y Arranque)', 'paracaidas', 0, '["Única"]'::jsonb, false),
  ('WW-POL-PAR', 'Polainas de Tobillo (Par para Fuerza / Salto)', 'polainas', 0, '["1kg","2kg"]'::jsonb, false);

create table public.store_orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.store_products(id),
  size text,
  quantity int not null default 1 check (quantity > 0),
  total_mxn int not null,
  status public.order_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- 10. BIENESTAR FUTURO (apagado por defecto con wellness_enabled = false)
create table public.wellness_bookings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  service_type text not null,
  price_mxn int not null default 0,
  scheduled_at timestamptz,
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- 11. AUDITORÍA
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 12. SECUENCIA Y TRIGGER DE MATRÍCULA AUTOMÁTICA (WW-2027-001)
create sequence if not exists public.ww_matricula_2027_seq start 1;

create or replace function public.assign_ww_matricula()
returns trigger
language plpgsql
as $$
begin
  if new.matricula is null and new.role = 'student' then
    new.matricula := 'WW-2027-' || lpad(nextval('public.ww_matricula_2027_seq')::text, 3, '0');
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_profiles_matricula
  before insert or update on public.profiles
  for each row execute function public.assign_ww_matricula();

-- 13. ÍNDICES
create index idx_profiles_guardian on public.profiles(guardian_id);
create index idx_enrollments_student_month on public.enrollments(student_id, billing_month);
create index idx_enrollments_status on public.enrollments(status);
create index idx_sessions_date on public.sessions(session_date);
create index idx_attendance_student on public.attendance(student_id);
create index idx_evaluations_student on public.evaluations(student_id);

-- 14. FUNCIONES HELPER SEGURAS (evitan recursión RLS)
create or replace function public.current_app_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_app_role() in ('owner', 'coach'), false)
$$;

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_app_role() = 'owner', false)
$$;

-- 15. ACTIVAR RLS EN TODAS LAS TABLAS
alter table public.app_settings enable row level security;
alter table public.branches enable row level security;
alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.coach_branches enable row level security;
alter table public.groups enable row level security;
alter table public.group_memberships enable row level security;
alter table public.plans enable row level security;
alter table public.enrollments enable row level security;
alter table public.sessions enable row level security;
alter table public.attendance enable row level security;
alter table public.evaluations enable row level security;
alter table public.store_products enable row level security;
alter table public.store_orders enable row level security;
alter table public.wellness_bookings enable row level security;
alter table public.audit_logs enable row level security;

-- 16. POLÍTICAS RLS ESTRICTAS (se reemplazan en 0002_fixes.sql)
create policy "settings_public_read" on public.app_settings for select using (true);
create policy "settings_owner_write" on public.app_settings for all using (public.is_owner()) with check (public.is_owner());

create policy "branches_public_read" on public.branches for select using (active = true or public.is_staff());
create policy "branches_owner_write" on public.branches for all using (public.is_owner()) with check (public.is_owner());

create policy "categories_public_read" on public.categories for select using (true);
create policy "categories_owner_write" on public.categories for all using (public.is_owner()) with check (public.is_owner());

create policy "plans_public_read" on public.plans for select using (true);
create policy "plans_owner_write" on public.plans for all using (public.is_owner()) with check (public.is_owner());

create policy "profiles_select_own_guardian_staff" on public.profiles
  for select using (auth.uid() = id or auth.uid() = guardian_id or public.is_staff());
create policy "profiles_update_own_safe" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()));
create policy "profiles_staff_all" on public.profiles
  for all using (public.is_staff()) with check (public.is_staff());

create policy "coach_branches_staff_read" on public.coach_branches for select using (public.is_staff());
create policy "coach_branches_owner_write" on public.coach_branches for all using (public.is_owner()) with check (public.is_owner());

create policy "groups_read" on public.groups for select using (active = true or public.is_staff());
create policy "groups_owner_write" on public.groups for all using (public.is_owner()) with check (public.is_owner());

create policy "memberships_read" on public.group_memberships
  for select using (auth.uid() = student_id or exists (select 1 from public.profiles p where p.id = student_id and p.guardian_id = auth.uid()) or public.is_staff());
create policy "memberships_staff_write" on public.group_memberships for all using (public.is_staff()) with check (public.is_staff());

create policy "enrollments_read" on public.enrollments
  for select using (auth.uid() = student_id or exists (select 1 from public.profiles p where p.id = student_id and p.guardian_id = auth.uid()) or public.is_staff());
create policy "enrollments_staff_write" on public.enrollments for all using (public.is_staff()) with check (public.is_staff());

create policy "sessions_auth_read" on public.sessions for select using (auth.role() = 'authenticated');
create policy "sessions_staff_write" on public.sessions for all using (public.is_staff()) with check (public.is_staff());

create policy "attendance_read" on public.attendance
  for select using (auth.uid() = student_id or exists (select 1 from public.profiles p where p.id = student_id and p.guardian_id = auth.uid()) or public.is_staff());
create policy "attendance_staff_write" on public.attendance for all using (public.is_staff()) with check (public.is_staff());

create policy "evaluations_read" on public.evaluations
  for select using (auth.uid() = student_id or exists (select 1 from public.profiles p where p.id = student_id and p.guardian_id = auth.uid()) or public.is_staff());
create policy "evaluations_staff_write" on public.evaluations for all using (public.is_staff()) with check (public.is_staff());

create policy "store_products_read" on public.store_products for select using (active = true or public.is_owner());
create policy "store_products_owner_write" on public.store_products for all using (public.is_owner()) with check (public.is_owner());

create policy "store_orders_read" on public.store_orders for select using (auth.uid() = profile_id or public.is_owner());
create policy "store_orders_insert_own" on public.store_orders for insert with check (auth.uid() = profile_id);
create policy "store_orders_owner_update" on public.store_orders for update using (public.is_owner());

create policy "wellness_read" on public.wellness_bookings for select using (auth.uid() = profile_id or public.is_owner());
create policy "wellness_insert_own" on public.wellness_bookings for insert with check (auth.uid() = profile_id);
create policy "wellness_owner_update" on public.wellness_bookings for update using (public.is_owner());

create policy "audit_owner_only" on public.audit_logs for select using (public.is_owner());
create policy "audit_insert_staff" on public.audit_logs for insert with check (public.is_staff());
