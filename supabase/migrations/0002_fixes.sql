-- ============================================================================
-- WILD WOLVES EDOMEX (Generación 2027) — Parche de Seguridad e Integridad
-- Archivo: supabase/migrations/0002_fixes.sql (se ejecuta sobre 0001)
-- ============================================================================

begin;

-- 1. NUEVOS ENUMS
do $$ begin
  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum ('cash', 'spei', 'card', 'waived');
  end if;
  if not exists (select 1 from pg_type where typname = 'lead_status') then
    create type public.lead_status as enum ('new', 'contacted', 'scheduled', 'attended', 'converted', 'closed');
  end if;
end $$;

-- 2. LIMPIAR POLÍTICAS DE 0001 ANTES DE DESACOPLAR profiles.id
drop policy if exists "settings_public_read" on public.app_settings;
drop policy if exists "settings_owner_write" on public.app_settings;
drop policy if exists "branches_public_read" on public.branches;
drop policy if exists "branches_owner_write" on public.branches;
drop policy if exists "categories_public_read" on public.categories;
drop policy if exists "categories_owner_write" on public.categories;
drop policy if exists "plans_public_read" on public.plans;
drop policy if exists "plans_owner_write" on public.plans;
drop policy if exists "profiles_select_own_guardian_staff" on public.profiles;
drop policy if exists "profiles_update_own_safe" on public.profiles;
drop policy if exists "profiles_staff_all" on public.profiles;
drop policy if exists "coach_branches_staff_read" on public.coach_branches;
drop policy if exists "coach_branches_owner_write" on public.coach_branches;
drop policy if exists "groups_read" on public.groups;
drop policy if exists "groups_owner_write" on public.groups;
drop policy if exists "memberships_read" on public.group_memberships;
drop policy if exists "memberships_staff_write" on public.group_memberships;
drop policy if exists "enrollments_read" on public.enrollments;
drop policy if exists "enrollments_staff_write" on public.enrollments;
drop policy if exists "sessions_auth_read" on public.sessions;
drop policy if exists "sessions_staff_write" on public.sessions;
drop policy if exists "attendance_read" on public.attendance;
drop policy if exists "attendance_staff_write" on public.attendance;
drop policy if exists "evaluations_read" on public.evaluations;
drop policy if exists "evaluations_staff_write" on public.evaluations;
drop policy if exists "store_products_read" on public.store_products;
drop policy if exists "store_products_owner_write" on public.store_products;
drop policy if exists "store_orders_read" on public.store_orders;
drop policy if exists "store_orders_insert_own" on public.store_orders;
drop policy if exists "store_orders_owner_update" on public.store_orders;
drop policy if exists "wellness_read" on public.wellness_bookings;
drop policy if exists "wellness_insert_own" on public.wellness_bookings;
drop policy if exists "wellness_owner_update" on public.wellness_bookings;
drop policy if exists "audit_owner_only" on public.audit_logs;
drop policy if exists "audit_insert_staff" on public.audit_logs;

-- 3. SEDES Y WHATSAPP BUSINESS OFICIAL (527202819563) + CDMX DESACTIVADAS
alter table public.branches alter column whatsapp set default '527202819563';

update public.branches
set whatsapp = '527202819563'
where slug = 'el-tenayo';

insert into public.branches (slug, name, address, reference, city, is_outdoor, whatsapp, active) values
  ('eden-juventino-rosas', 'Sede Edén Juventino Rosas', 'Por confirmar al autorizar permisos', 'Pendiente de confirmación de permisos', 'Ciudad de México', true, '527202819563', false),
  ('campos-revolucion', 'Sede Campos Revolución', 'Por confirmar al autorizar permisos', 'Pendiente de confirmación de permisos', 'Ciudad de México', true, '527202819563', false)
on conflict (slug) do update set
  whatsapp = excluded.whatsapp;

-- 4. ALINEAR PLANES CON config/wild-wolves.ts (DROP_IN_PRICE_MXN = 60, MENSUAL_12 = 480)
update public.plans set price_mxn = 60, classes_per_month = 1 where code = 'DROP_IN';
update public.plans set price_mxn = 480, classes_per_month = 12 where code = 'MENSUAL_12';

-- 5. DESACOPLAR profiles.id DE auth.users(id) PARA MENORES SIN CORREO (6+)
do $$
declare
  v_conname text;
begin
  select c.conname into v_conname
  from pg_constraint c
  join pg_attribute a
    on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
  where c.conrelid = 'public.profiles'::regclass
    and c.contype = 'f'
    and c.confrelid = 'auth.users'::regclass
    and a.attname = 'id'
  limit 1;

  if v_conname is not null then
    execute format('alter table public.profiles drop constraint %I', v_conname);
  end if;
end $$;

alter table public.profiles alter column id set default gen_random_uuid();
alter table public.profiles add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;

update public.profiles p
set auth_user_id = p.id
where p.auth_user_id is null
  and exists (select 1 from auth.users u where u.id = p.id);

-- 6. HELPERS SECURITY DEFINER (sin recursión RLS)
create or replace function public.get_my_profile_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select id from public.profiles where auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.current_app_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_app_role() = 'owner', false);
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.current_app_role() in ('owner', 'coach'), false);
$$;

create or replace function public.is_guardian_of(p_student_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_student_id
      and p.guardian_id = public.get_my_profile_id()
  );
$$;

create or replace function public.is_coach_of_branch(p_branch_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_owner()
    or (
      public.current_app_role() = 'coach'
      and p_branch_id is not null
      and exists (
        select 1 from public.coach_branches cb
        where cb.coach_id = public.get_my_profile_id()
          and cb.branch_id = p_branch_id
      )
    );
$$;

create or replace function public.is_coach_of_student(p_student_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_owner()
    or (
      public.current_app_role() = 'coach'
      and exists (
        select 1 from public.profiles p
        where p.id = p_student_id
          and (
            exists (
              select 1 from public.coach_branches cb
              where cb.coach_id = public.get_my_profile_id()
                and cb.branch_id = p.home_branch_id
            )
            or exists (
              select 1
              from public.group_memberships gm
              join public.groups g on g.id = gm.group_id
              join public.coach_branches cb on cb.branch_id = g.branch_id
              where gm.student_id = p.id
                and cb.coach_id = public.get_my_profile_id()
            )
          )
      )
    );
$$;

-- 7. SEPARAR updated_at Y assign_ww_matricula() (solo BEFORE INSERT) + BLOQUEO DE COLUMNAS
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_matricula on public.profiles;

create or replace function public.assign_ww_matricula()
returns trigger
language plpgsql
as $$
begin
  if new.matricula is null and new.role = 'student' then
    new.matricula := 'WW-2027-' || lpad(nextval('public.ww_matricula_2027_seq')::text, 3, '0');
  end if;
  return new;
end;
$$;

create trigger trg_profiles_matricula
  before insert on public.profiles
  for each row execute function public.assign_ww_matricula();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.role(), '') = 'service_role'
     or current_setting('request.jwt.claims', true) is null
     or public.is_owner() then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.guardian_id is distinct from old.guardian_id
     or new.matricula is distinct from old.matricula
     or new.home_branch_id is distinct from old.home_branch_id
     or new.active is distinct from old.active
     or new.auth_user_id is distinct from old.auth_user_id then
    raise exception 'No tienes permiso para modificar role, guardian_id, matricula, home_branch_id, active ni auth_user_id.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- 8. TRIGGER on_auth_user_created (rol fijo 'student' + respeta public_registration_enabled)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reg_enabled boolean;
  v_default_branch uuid;
  v_is_admin_created boolean;
begin
  v_is_admin_created := coalesce((new.raw_app_meta_data ->> 'created_by_admin')::boolean, false);

  select enabled into v_reg_enabled
  from public.app_settings
  where key = 'public_registration_enabled';

  if not coalesce(v_reg_enabled, false) and not v_is_admin_created then
    raise exception 'El auto-registro público está deshabilitado temporalmente.';
  end if;

  select id into v_default_branch
  from public.branches
  where slug = 'el-tenayo'
  limit 1;

  insert into public.profiles (auth_user_id, full_name, role, home_branch_id)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'atleta'), '@', 1)),
    'student',
    v_default_branch
  )
  on conflict (auth_user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 9. TABLA trial_leads ("1.ª clase muestra gratis")
create table if not exists public.trial_leads (
  id uuid primary key default gen_random_uuid(),
  athlete_name text not null,
  athlete_age int check (athlete_age is null or (athlete_age >= 4 and athlete_age <= 100)),
  gender_branch public.gender_branch,
  category_code text references public.categories(code) on delete set null,
  is_minor boolean not null default false,
  guardian_name text,
  has_siblings boolean not null default false,
  siblings_count int not null default 0 check (siblings_count >= 0),
  branch_id uuid references public.branches(id) on delete set null,
  preferred_date date,
  phone_whatsapp text not null,
  source text not null default 'qr_landing',
  status public.lead_status not null default 'new',
  notes text,
  created_at timestamptz not null default now(),
  check (not is_minor or nullif(trim(coalesce(guardian_name, '')), '') is not null)
);

-- 10. enrollments + payments (índice parcial único, checks, descuento y auditoría)
alter table public.enrollments
  add column if not exists base_price_mxn int not null default 480,
  add column if not exists updated_at timestamptz not null default now();

alter table public.enrollments drop constraint if exists chk_enrollments_billing_first_day;
alter table public.enrollments
  add constraint chk_enrollments_billing_first_day
  check (extract(day from billing_month) = 1);

alter table public.enrollments drop constraint if exists chk_enrollments_due_date;
alter table public.enrollments
  add constraint chk_enrollments_due_date
  check (due_date <= billing_month or plan_code = 'DROP_IN');

alter table public.enrollments drop constraint if exists chk_enrollments_amount_nonneg;
alter table public.enrollments
  add constraint chk_enrollments_amount_nonneg
  check (amount_due_mxn >= 0 and base_price_mxn >= 0);

create unique index if not exists idx_enrollments_unique_monthly
  on public.enrollments (student_id, billing_month)
  where plan_code <> 'DROP_IN';

create or replace function public.compute_enrollment_pricing()
returns trigger
language plpgsql
as $$
declare
  v_price int;
begin
  select price_mxn into v_price from public.plans where code = new.plan_code;
  if v_price is null then
    raise exception 'Plan inválido: %', new.plan_code;
  end if;

  if tg_op = 'INSERT'
     or new.plan_code is distinct from old.plan_code
     or new.family_discount_pct is distinct from old.family_discount_pct then
    new.base_price_mxn := v_price;
    new.amount_due_mxn := round(v_price * (100 - new.family_discount_pct) / 100.0);
  end if;

  if new.branch_id is null then
    select home_branch_id into new.branch_id from public.profiles where id = new.student_id;
  end if;

  if new.status = 'paid' and new.paid_at is null then
    new.paid_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enrollments_pricing on public.enrollments;
create trigger trg_enrollments_pricing
  before insert or update on public.enrollments
  for each row execute function public.compute_enrollment_pricing();

drop trigger if exists trg_enrollments_updated_at on public.enrollments;
create trigger trg_enrollments_updated_at
  before update on public.enrollments
  for each row execute function public.set_updated_at();

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  amount_mxn int not null check (amount_mxn >= 0),
  method public.payment_method not null,
  reference text,
  recorded_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create or replace function public.sync_enrollment_on_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.recorded_by is null and auth.uid() is not null then
    new.recorded_by := public.get_my_profile_id();
  end if;

  select coalesce(new.branch_id, e.branch_id), e.student_id
    into new.branch_id, new.student_id
  from public.enrollments e
  where e.id = new.enrollment_id;

  return new;
end;
$$;

drop trigger if exists trg_payments_before_insert on public.payments;
create trigger trg_payments_before_insert
  before insert on public.payments
  for each row execute function public.sync_enrollment_on_payment();

create or replace function public.mark_enrollment_paid_if_covered()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_due int;
  v_paid_total int;
begin
  select amount_due_mxn into v_due from public.enrollments where id = new.enrollment_id;
  select coalesce(sum(amount_mxn), 0) into v_paid_total from public.payments where enrollment_id = new.enrollment_id;

  if v_due is not null and v_paid_total >= v_due then
    update public.enrollments
    set status = 'paid', paid_at = coalesce(paid_at, now())
    where id = new.enrollment_id and status <> 'paid';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_payments_after_insert on public.payments;
create trigger trg_payments_after_insert
  after insert on public.payments
  for each row execute function public.mark_enrollment_paid_if_covered();

-- 11. CATÁLOGO wellness_services + TRIGGERS EN store_orders Y wellness_bookings
create table if not exists public.wellness_services (
  code text primary key,
  name text not null,
  price_mxn int not null default 0 check (price_mxn >= 0),
  duration_min int,
  active boolean not null default false,
  created_at timestamptz not null default now()
);

insert into public.wellness_services (code, name, price_mxn, duration_min, active) values
  ('masaje_1_zona', 'Masaje Descontracturante (1 Zona)', 0, 30, false),
  ('masaje_completo', 'Masaje Descontracturante Completo', 0, 60, false),
  ('ajuste_quiropractico', 'Ajuste Quiropráctico', 0, 30, false),
  ('plan_alimenticio', 'Plan Alimenticio Personalizado', 0, null, false),
  ('rutina_casa', 'Rutina en Casa', 0, null, false)
on conflict (code) do nothing;

alter table public.wellness_bookings drop constraint if exists fk_wellness_bookings_service;
alter table public.wellness_bookings
  add constraint fk_wellness_bookings_service
  foreign key (service_type) references public.wellness_services(code);

create or replace function public.enforce_store_order_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store_enabled boolean;
  v_price int;
  v_active boolean;
begin
  select enabled into v_store_enabled from public.app_settings where key = 'store_enabled';

  if not coalesce(v_store_enabled, false)
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.is_owner() then
    raise exception 'La Tienda Oficial está desactivada actualmente.';
  end if;

  select price_mxn, active into v_price, v_active
  from public.store_products
  where id = new.product_id;

  if v_price is null then
    raise exception 'Producto no encontrado.';
  end if;

  if not v_active and not public.is_owner() then
    raise exception 'Este producto aún no está disponible para venta.';
  end if;

  if v_price <= 0 and not public.is_owner() then
    raise exception 'Este producto aún no tiene precio oficial configurado.';
  end if;

  new.total_mxn := v_price * new.quantity;

  if not public.is_owner() and coalesce(auth.role(), '') <> 'service_role' then
    new.status := 'pending';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_store_orders_enforce on public.store_orders;
create trigger trg_store_orders_enforce
  before insert on public.store_orders
  for each row execute function public.enforce_store_order_rules();

create or replace function public.enforce_wellness_booking_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wellness_enabled boolean;
  v_price int;
  v_active boolean;
begin
  select enabled into v_wellness_enabled from public.app_settings where key = 'wellness_enabled';

  if not coalesce(v_wellness_enabled, false)
     and coalesce(auth.role(), '') <> 'service_role'
     and not public.is_owner() then
    raise exception 'El módulo de Bienestar está desactivado actualmente.';
  end if;

  select price_mxn, active into v_price, v_active
  from public.wellness_services
  where code = new.service_type;

  if v_price is null then
    raise exception 'Servicio de bienestar no válido: %', new.service_type;
  end if;

  if not v_active and not public.is_owner() then
    raise exception 'Este servicio aún no está activo.';
  end if;

  new.price_mxn := v_price;

  if not public.is_owner() and coalesce(auth.role(), '') <> 'service_role' then
    new.status := 'requested';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_wellness_bookings_enforce on public.wellness_bookings;
create trigger trg_wellness_bookings_enforce
  before insert on public.wellness_bookings
  for each row execute function public.enforce_wellness_booking_rules();

-- 12. SESSIONS, GROUPS Y COHERENCIA DE allows_mixed
alter table public.sessions
  add column if not exists rescheduled_to_date date;

alter table public.sessions drop constraint if exists chk_sessions_rescheduled_date;
alter table public.sessions
  add constraint chk_sessions_rescheduled_date
  check (rescheduled_to_date is null or rescheduled_to_date > session_date);

alter table public.sessions drop constraint if exists uq_sessions_group_date;
alter table public.sessions
  add constraint uq_sessions_group_date unique (group_id, session_date);

alter table public.groups alter column gender_branch drop default;

create or replace function public.check_group_mixed_allowed()
returns trigger
language plpgsql
as $$
declare
  v_allows_mixed boolean;
begin
  select allows_mixed into v_allows_mixed
  from public.categories
  where code = new.category_code;

  if new.gender_branch = 'mixta' and not coalesce(v_allows_mixed, false) then
    raise exception 'La categoría % no permite rama mixta según el catálogo ADEMEBA.', new.category_code;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_groups_check_mixed on public.groups;
create trigger trg_groups_check_mixed
  before insert or update of category_code, gender_branch on public.groups
  for each row execute function public.check_group_mixed_allowed();

-- 13. BUCKET PRIVADO payment-receipts + RPC submit_payment_receipt
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-receipts',
  'payment-receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

drop policy if exists "receipts_upload_authorized" on storage.objects;
create policy "receipts_upload_authorized" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and exists (
      select 1 from public.enrollments e
      where e.id::text = split_part(name, '/', 1)
        and (
          e.student_id = public.get_my_profile_id()
          or public.is_guardian_of(e.student_id)
          or public.is_coach_of_branch(e.branch_id)
        )
    )
  );

drop policy if exists "receipts_read_authorized" on storage.objects;
create policy "receipts_read_authorized" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-receipts'
    and exists (
      select 1 from public.enrollments e
      where e.id::text = split_part(name, '/', 1)
        and (
          e.student_id = public.get_my_profile_id()
          or public.is_guardian_of(e.student_id)
          or public.is_coach_of_branch(e.branch_id)
        )
    )
  );

drop policy if exists "receipts_delete_owner" on storage.objects;
create policy "receipts_delete_owner" on storage.objects
  for delete to authenticated
  using (bucket_id = 'payment-receipts' and public.is_owner());

create or replace function public.submit_payment_receipt(
  p_enrollment_id uuid,
  p_receipt_path text
)
returns public.enrollments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_enrollment public.enrollments;
  v_clean_path text;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para enviar un comprobante.';
  end if;

  v_clean_path := trim(coalesce(p_receipt_path, ''));
  if v_clean_path = ''
     or position('..' in v_clean_path) > 0
     or left(v_clean_path, length(p_enrollment_id::text) + 1) <> p_enrollment_id::text || '/' then
    raise exception 'Ruta de comprobante inválida. Debe iniciar con "<enrollment_id>/".';
  end if;

  select * into v_enrollment from public.enrollments where id = p_enrollment_id;
  if v_enrollment.id is null then
    raise exception 'Inscripción no encontrada.';
  end if;

  if not (
    v_enrollment.student_id = public.get_my_profile_id()
    or public.is_guardian_of(v_enrollment.student_id)
    or public.is_coach_of_branch(v_enrollment.branch_id)
  ) then
    raise exception 'No tienes permiso para subir comprobantes de esta inscripción.';
  end if;

  if v_enrollment.status not in ('pending', 'overdue') then
    raise exception 'Solo puedes enviar comprobante cuando el estatus es pending u overdue.';
  end if;

  update public.enrollments
  set receipt_path = v_clean_path,
      status = 'under_review',
      updated_at = now()
  where id = p_enrollment_id
  returning * into v_enrollment;

  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
  values (
    public.get_my_profile_id(),
    'SUBMIT_PAYMENT_RECEIPT',
    'enrollments',
    p_enrollment_id::text,
    jsonb_build_object('receipt_path', v_clean_path)
  );

  return v_enrollment;
end;
$$;

revoke all on function public.submit_payment_receipt(uuid, text) from public;
grant execute on function public.submit_payment_receipt(uuid, text) to authenticated;

-- 14. ÍNDICES FK FALTANTES
create index if not exists idx_profiles_auth_user_id on public.profiles(auth_user_id);
create index if not exists idx_profiles_home_branch on public.profiles(home_branch_id);
create index if not exists idx_coach_branches_branch on public.coach_branches(branch_id);
create index if not exists idx_groups_branch on public.groups(branch_id);
create index if not exists idx_groups_category on public.groups(category_code);
create index if not exists idx_groups_coach on public.groups(coach_id);
create index if not exists idx_group_memberships_student on public.group_memberships(student_id);
create index if not exists idx_group_memberships_group on public.group_memberships(group_id);
create index if not exists idx_enrollments_branch on public.enrollments(branch_id);
create index if not exists idx_enrollments_plan on public.enrollments(plan_code);
create index if not exists idx_payments_enrollment on public.payments(enrollment_id);
create index if not exists idx_payments_student on public.payments(student_id);
create index if not exists idx_payments_branch on public.payments(branch_id);
create index if not exists idx_payments_recorded_by on public.payments(recorded_by);
create index if not exists idx_attendance_recorded_by on public.attendance(recorded_by);
create index if not exists idx_evaluations_coach on public.evaluations(coach_id);
create index if not exists idx_store_orders_profile on public.store_orders(profile_id);
create index if not exists idx_store_orders_product on public.store_orders(product_id);
create index if not exists idx_wellness_bookings_profile on public.wellness_bookings(profile_id);
create index if not exists idx_wellness_bookings_service on public.wellness_bookings(service_type);
create index if not exists idx_trial_leads_branch_status on public.trial_leads(branch_id, status, created_at desc);
create index if not exists idx_audit_logs_actor_created on public.audit_logs(actor_id, created_at desc);

-- 15. ACTIVAR RLS EN TABLAS NUEVAS Y RECREAR POLÍTICAS ESTRICTAS (SCOPED POR coach_branches)
alter table public.trial_leads enable row level security;
alter table public.payments enable row level security;
alter table public.wellness_services enable row level security;

create policy "settings_public_read" on public.app_settings for select using (true);
create policy "settings_owner_write" on public.app_settings for all using (public.is_owner()) with check (public.is_owner());

create policy "branches_public_read" on public.branches for select using (active = true or public.is_staff());
create policy "branches_owner_write" on public.branches for all using (public.is_owner()) with check (public.is_owner());

create policy "categories_public_read" on public.categories for select using (true);
create policy "categories_owner_write" on public.categories for all using (public.is_owner()) with check (public.is_owner());

create policy "plans_public_read" on public.plans for select using (active = true or public.is_owner());
create policy "plans_owner_write" on public.plans for all using (public.is_owner()) with check (public.is_owner());

create policy "wellness_services_read" on public.wellness_services for select using (active = true or public.is_owner());
create policy "wellness_services_owner_write" on public.wellness_services for all using (public.is_owner()) with check (public.is_owner());

create policy "profiles_select_scoped" on public.profiles for select to authenticated
  using (id = public.get_my_profile_id() or public.is_guardian_of(id) or public.is_coach_of_student(id));

create policy "profiles_insert_authorized" on public.profiles for insert to authenticated
  with check (
    public.is_owner()
    or (public.current_app_role() = 'coach' and role = 'student' and public.is_coach_of_branch(home_branch_id))
    or (
      public.current_app_role() = 'guardian'
      and role = 'student'
      and guardian_id = public.get_my_profile_id()
      and auth_user_id is null
    )
  );

create policy "profiles_update_scoped" on public.profiles for update to authenticated
  using (id = public.get_my_profile_id() or public.is_guardian_of(id) or public.is_coach_of_student(id))
  with check (id = public.get_my_profile_id() or public.is_guardian_of(id) or public.is_coach_of_student(id));

create policy "profiles_delete_owner" on public.profiles for delete to authenticated
  using (public.is_owner());

create policy "coach_branches_select_scoped" on public.coach_branches for select to authenticated
  using (coach_id = public.get_my_profile_id() or public.is_owner());
create policy "coach_branches_owner_write" on public.coach_branches for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

create policy "groups_read_scoped" on public.groups for select
  using (
    (active = true and exists (select 1 from public.branches b where b.id = branch_id and b.active = true))
    or public.is_coach_of_branch(branch_id)
  );
create policy "groups_owner_write" on public.groups for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

create policy "memberships_select_scoped" on public.group_memberships for select to authenticated
  using (
    student_id = public.get_my_profile_id()
    or public.is_guardian_of(student_id)
    or exists (select 1 from public.groups g where g.id = group_id and public.is_coach_of_branch(g.branch_id))
  );
create policy "memberships_manage_scoped" on public.group_memberships for all to authenticated
  using (exists (select 1 from public.groups g where g.id = group_id and public.is_coach_of_branch(g.branch_id)))
  with check (exists (select 1 from public.groups g where g.id = group_id and public.is_coach_of_branch(g.branch_id)));

create policy "enrollments_select_scoped" on public.enrollments for select to authenticated
  using (
    student_id = public.get_my_profile_id()
    or public.is_guardian_of(student_id)
    or public.is_coach_of_branch(branch_id)
  );
create policy "enrollments_manage_scoped" on public.enrollments for all to authenticated
  using (public.is_coach_of_branch(branch_id))
  with check (public.is_coach_of_branch(branch_id));

create policy "payments_select_scoped" on public.payments for select to authenticated
  using (
    student_id = public.get_my_profile_id()
    or public.is_guardian_of(student_id)
    or public.is_coach_of_branch(branch_id)
  );
create policy "payments_insert_scoped" on public.payments for insert to authenticated
  with check (public.is_coach_of_branch(branch_id));
create policy "payments_update_owner" on public.payments for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
create policy "payments_delete_owner" on public.payments for delete to authenticated
  using (public.is_owner());

create policy "sessions_select_scoped" on public.sessions for select to authenticated
  using (
    public.is_owner()
    or exists (select 1 from public.groups g where g.id = group_id and public.is_coach_of_branch(g.branch_id))
    or exists (
      select 1 from public.group_memberships gm
      where gm.group_id = sessions.group_id
        and (gm.student_id = public.get_my_profile_id() or public.is_guardian_of(gm.student_id))
    )
  );
create policy "sessions_manage_scoped" on public.sessions for all to authenticated
  using (exists (select 1 from public.groups g where g.id = group_id and public.is_coach_of_branch(g.branch_id)))
  with check (exists (select 1 from public.groups g where g.id = group_id and public.is_coach_of_branch(g.branch_id)));

create policy "attendance_select_scoped" on public.attendance for select to authenticated
  using (
    student_id = public.get_my_profile_id()
    or public.is_guardian_of(student_id)
    or exists (
      select 1 from public.sessions s
      join public.groups g on g.id = s.group_id
      where s.id = session_id and public.is_coach_of_branch(g.branch_id)
    )
  );
create policy "attendance_manage_scoped" on public.attendance for all to authenticated
  using (
    exists (
      select 1 from public.sessions s
      join public.groups g on g.id = s.group_id
      where s.id = session_id and public.is_coach_of_branch(g.branch_id)
    )
  )
  with check (
    exists (
      select 1 from public.sessions s
      join public.groups g on g.id = s.group_id
      where s.id = session_id and public.is_coach_of_branch(g.branch_id)
    )
  );

create policy "evaluations_select_scoped" on public.evaluations for select to authenticated
  using (student_id = public.get_my_profile_id() or public.is_guardian_of(student_id) or public.is_coach_of_student(student_id));
create policy "evaluations_manage_scoped" on public.evaluations for all to authenticated
  using (public.is_coach_of_student(student_id))
  with check (public.is_coach_of_student(student_id));

create policy "store_products_read" on public.store_products for select
  using (active = true or public.is_owner());
create policy "store_products_owner_write" on public.store_products for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

create policy "store_orders_select_scoped" on public.store_orders for select to authenticated
  using (profile_id = public.get_my_profile_id() or public.is_guardian_of(profile_id) or public.is_owner());
create policy "store_orders_insert_own" on public.store_orders for insert to authenticated
  with check (profile_id = public.get_my_profile_id() or public.is_guardian_of(profile_id));
create policy "store_orders_owner_update" on public.store_orders for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

create policy "wellness_select_scoped" on public.wellness_bookings for select to authenticated
  using (profile_id = public.get_my_profile_id() or public.is_guardian_of(profile_id) or public.is_owner());
create policy "wellness_insert_own" on public.wellness_bookings for insert to authenticated
  with check (profile_id = public.get_my_profile_id() or public.is_guardian_of(profile_id));
create policy "wellness_owner_update" on public.wellness_bookings for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

create policy "trial_leads_insert_public" on public.trial_leads for insert to anon, authenticated
  with check (status = 'new');
create policy "trial_leads_select_scoped" on public.trial_leads for select to authenticated
  using (public.is_owner() or public.is_coach_of_branch(branch_id));
create policy "trial_leads_update_scoped" on public.trial_leads for update to authenticated
  using (public.is_owner() or public.is_coach_of_branch(branch_id))
  with check (public.is_owner() or public.is_coach_of_branch(branch_id));
create policy "trial_leads_delete_owner" on public.trial_leads for delete to authenticated
  using (public.is_owner());

create policy "audit_owner_select" on public.audit_logs for select to authenticated
  using (public.is_owner());
create policy "audit_staff_insert" on public.audit_logs for insert to authenticated
  with check (public.is_staff() and (actor_id is null or actor_id = public.get_my_profile_id()));

commit;
