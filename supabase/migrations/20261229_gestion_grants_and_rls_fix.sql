-- ============================================================================
-- WILD WOLVES — Corrección de privilegios (GRANT) y RLS sin recursión (/gestion)
-- Ejecutar en Supabase SQL Editor si las consultas devuelven 403 / 42501
-- ============================================================================

grant usage on schema public to authenticated, service_role;

revoke all on
  public.sedes,
  public.categorias,
  public.alumnos,
  public.asistencias,
  public.productos_tienda,
  public.movimientos_finanzas
from anon, public;

grant select, insert, update, delete on
  public.sedes,
  public.categorias,
  public.alumnos,
  public.asistencias,
  public.productos_tienda,
  public.movimientos_finanzas
to authenticated, service_role;

grant execute on function public.registrar_venta_tienda(
  uuid, date, uuid, uuid, uuid, integer, text, text
) to authenticated, service_role;

alter table public.sedes enable row level security;
alter table public.categorias enable row level security;
alter table public.alumnos enable row level security;
alter table public.asistencias enable row level security;
alter table public.productos_tienda enable row level security;
alter table public.movimientos_finanzas enable row level security;

drop policy if exists "sedes_admin_only" on public.sedes;
create policy "sedes_admin_only"
  on public.sedes
  for all
  to authenticated
  using (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com')
  with check (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com');

drop policy if exists "categorias_admin_only" on public.categorias;
create policy "categorias_admin_only"
  on public.categorias
  for all
  to authenticated
  using (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com')
  with check (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com');

drop policy if exists "alumnos_admin_only" on public.alumnos;
create policy "alumnos_admin_only"
  on public.alumnos
  for all
  to authenticated
  using (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com')
  with check (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com');

drop policy if exists "asistencias_admin_only" on public.asistencias;
create policy "asistencias_admin_only"
  on public.asistencias
  for all
  to authenticated
  using (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com')
  with check (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com');

drop policy if exists "productos_tienda_admin_only" on public.productos_tienda;
create policy "productos_tienda_admin_only"
  on public.productos_tienda
  for all
  to authenticated
  using (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com')
  with check (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com');

drop policy if exists "movimientos_finanzas_admin_only" on public.movimientos_finanzas;
create policy "movimientos_finanzas_admin_only"
  on public.movimientos_finanzas
  for all
  to authenticated
  using (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com')
  with check (lower(trim(coalesce(auth.jwt() ->> 'email', ''))) = 'wildwolvescdmx@gmail.com');
