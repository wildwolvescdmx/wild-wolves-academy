-- ============================================================================
-- WILD WOLVES EDOMEX — Ruteo único al tutor + descuento familiar automático
-- Archivo: supabase/migrations/0003_notifications_and_family_discount.sql
-- ============================================================================

begin;

-- 1. Lista deduplicada de destinatarios por sede (1 sola fila por tutor)
create or replace function public.get_branch_notification_recipients(p_branch_id uuid)
returns table (
  recipient_profile_id uuid,
  recipient_name text,
  phone_whatsapp text,
  athletes_count bigint,
  athletes_names text[]
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_coach_of_branch(p_branch_id) then
    raise exception 'No tienes permiso para consultar destinatarios de esta sede.';
  end if;

  return query
  with active_athletes as (
    select distinct
      p.id as student_id,
      p.full_name as student_name,
      coalesce(p.guardian_id, p.id) as recipient_id
    from public.profiles p
    where p.role = 'student'
      and p.active = true
      and (
        p.home_branch_id = p_branch_id
        or exists (
          select 1
          from public.group_memberships gm
          join public.groups g on g.id = gm.group_id
          where gm.student_id = p.id
            and gm.status in ('trial', 'active')
            and g.branch_id = p_branch_id
        )
      )
  )
  select
    r.id as recipient_profile_id,
    r.full_name as recipient_name,
    r.phone_whatsapp,
    count(a.student_id) as athletes_count,
    array_agg(a.student_name order by a.student_name) as athletes_names
  from active_athletes a
  join public.profiles r on r.id = a.recipient_id
  where r.active = true
    and nullif(trim(coalesce(r.phone_whatsapp, '')), '') is not null
  group by r.id, r.full_name, r.phone_whatsapp
  order by r.full_name;
end;
$$;

revoke all on function public.get_branch_notification_recipients(uuid) from public;
grant execute on function public.get_branch_notification_recipients(uuid) to authenticated;

-- 2. Descuento familiar automático (10%) desde el 2.º hermano en el mismo mes
create or replace function public.compute_enrollment_pricing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_price int;
  v_guardian_id uuid;
  v_siblings_count int := 0;
begin
  select price_mxn into v_price from public.plans where code = new.plan_code;
  if v_price is null then
    raise exception 'Plan inválido: %', new.plan_code;
  end if;

  if new.branch_id is null then
    select home_branch_id into new.branch_id from public.profiles where id = new.student_id;
  end if;

  if tg_op = 'INSERT' and new.plan_code <> 'DROP_IN' and new.family_discount_pct = 0 then
    select guardian_id into v_guardian_id from public.profiles where id = new.student_id;
    if v_guardian_id is not null then
      select count(*) into v_siblings_count
      from public.enrollments e
      join public.profiles p on p.id = e.student_id
      where p.guardian_id = v_guardian_id
        and e.student_id <> new.student_id
        and e.billing_month = new.billing_month
        and e.plan_code <> 'DROP_IN';

      if v_siblings_count >= 1 then
        new.family_discount_pct := 10;
      end if;
    end if;
  end if;

  if tg_op = 'INSERT'
     or new.plan_code is distinct from old.plan_code
     or new.family_discount_pct is distinct from old.family_discount_pct then
    new.base_price_mxn := v_price;
    new.amount_due_mxn := round(v_price * (100 - new.family_discount_pct) / 100.0);
  end if;

  if new.status = 'paid' and new.paid_at is null then
    new.paid_at := now();
  end if;

  return new;
end;
$$;

commit;
