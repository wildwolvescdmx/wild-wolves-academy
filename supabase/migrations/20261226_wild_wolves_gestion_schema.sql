-- ============================================================================
-- WILD WOLVES — Sistema Interno de Gestión (CDMX / GAM / EDOMEX)
-- Migración SQL limpia, aditiva y con RLS sin recursión
-- Whitelist estricta: wildwolvescdmx@gmail.com
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. SEDES
-- ----------------------------------------------------------------------------
create table if not exists public.sedes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  estado_region text not null check (estado_region in ('CDMX / GAM', 'EDOMEX')),
  permite_cobro_clase boolean not null default false,
  precio_clase_default numeric(10, 2) not null default 0 check (precio_clase_default >= 0),
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. CATEGORÍAS
-- ----------------------------------------------------------------------------
create table if not exists public.categorias (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  rama text not null check (rama in ('Femenil', 'Varonil', 'Mixta')),
  edad_min integer not null default 0 check (edad_min >= 0),
  edad_max integer not null default 120 check (edad_max >= edad_min),
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  unique (nombre, rama)
);

-- ----------------------------------------------------------------------------
-- 3. ALUMNOS
-- ----------------------------------------------------------------------------
create table if not exists public.alumnos (
  id uuid primary key default gen_random_uuid(),
  sede_id uuid not null references public.sedes(id) on delete restrict,
  categoria_id uuid not null references public.categorias(id) on delete restrict,
  nombre_completo text not null,
  edad integer check (edad is null or (edad >= 0 and edad <= 120)),
  fecha_nacimiento date,
  telefono_alumno text default '',
  nombre_padre_tutor text default '',
  telefono_padre_tutor text default '',
  notas_medicas_o_emergencia text default '',
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_alumnos_sede on public.alumnos(sede_id);
create index if not exists idx_alumnos_categoria on public.alumnos(categoria_id);
create index if not exists idx_alumnos_activo on public.alumnos(activo);

-- ----------------------------------------------------------------------------
-- 4. ASISTENCIAS
-- ----------------------------------------------------------------------------
create table if not exists public.asistencias (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.alumnos(id) on delete cascade,
  sede_id uuid not null references public.sedes(id) on delete restrict,
  categoria_id uuid not null references public.categorias(id) on delete restrict,
  fecha date not null,
  presente boolean not null default false,
  pagado boolean not null default false,
  monto_cobrado numeric(10, 2) not null default 0 check (monto_cobrado >= 0),
  metodo_pago text not null check (metodo_pago in ('Efectivo', 'Transferencia', 'Gratis', 'Pendiente')),
  notas text default '',
  created_at timestamptz not null default now(),
  unique (alumno_id, fecha)
);

create index if not exists idx_asistencias_fecha on public.asistencias(fecha desc);
create index if not exists idx_asistencias_sede_fecha on public.asistencias(sede_id, fecha desc);
create index if not exists idx_asistencias_alumno on public.asistencias(alumno_id);

-- ----------------------------------------------------------------------------
-- 5. PRODUCTOS TIENDA
-- ----------------------------------------------------------------------------
create table if not exists public.productos_tienda (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  categoria_producto text not null check (
    categoria_producto in (
      'Uniformes',
      'Balones',
      'Cuerdas',
      'Paracaídas',
      'Polainas',
      'Accesorios',
      'Bebidas'
    )
  ),
  precio_costo numeric(10, 2) not null default 0 check (precio_costo >= 0),
  precio_venta numeric(10, 2) not null default 0 check (precio_venta >= 0),
  stock_actual integer not null default 0 check (stock_actual >= 0),
  stock_minimo integer not null default 5 check (stock_minimo >= 0),
  sede_asignada uuid references public.sedes(id) on delete set null,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_productos_tienda_activo on public.productos_tienda(activo);
create index if not exists idx_productos_tienda_sede on public.productos_tienda(sede_asignada);

-- ----------------------------------------------------------------------------
-- 6. MOVIMIENTOS FINANZAS
-- ----------------------------------------------------------------------------
create table if not exists public.movimientos_finanzas (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  tipo text not null check (tipo in ('Ingreso', 'Egreso')),
  origen text not null check (
    origen in (
      'Clase El Tenayo',
      'Tienda',
      'Mensualidad',
      'Gasto Operativo',
      'Otro'
    )
  ),
  sede_id uuid references public.sedes(id) on delete set null,
  alumno_id uuid references public.alumnos(id) on delete set null,
  producto_id uuid references public.productos_tienda(id) on delete set null,
  asistencia_id uuid references public.asistencias(id) on delete set null,
  cantidad integer not null default 1 check (cantidad > 0),
  concepto text not null,
  monto_total numeric(10, 2) not null default 0 check (monto_total >= 0),
  metodo_pago text not null default 'Efectivo' check (
    metodo_pago in ('Efectivo', 'Transferencia', 'Gratis', 'Pendiente')
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_movimientos_fecha on public.movimientos_finanzas(fecha desc);
create index if not exists idx_movimientos_tipo on public.movimientos_finanzas(tipo);
create index if not exists idx_movimientos_sede on public.movimientos_finanzas(sede_id);
create unique index if not exists idx_movimientos_asistencia_unique
  on public.movimientos_finanzas(asistencia_id)
  where asistencia_id is not null;

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (LIMPIA Y SIN RECURSIÓN)
-- Solo permite acceso al correo autorizado wildwolvescdmx@gmail.com
-- ----------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;
revoke all on public.sedes,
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

-- ----------------------------------------------------------------------------
-- SEMILLAS INICIALES DE CATÁLOGO (IDEMPOTENTES)
-- ----------------------------------------------------------------------------
insert into public.sedes (id, nombre, estado_region, permite_cobro_clase, precio_clase_default, activa)
values
  ('11111111-1111-4111-8111-111111111101', 'EDEN Juventino Rosas', 'CDMX / GAM', false, 0, true),
  ('11111111-1111-4111-8111-111111111102', 'El Tenayo (Tlalnepantla)', 'EDOMEX', true, 40, true)
on conflict (nombre) do update set
  estado_region = excluded.estado_region,
  permite_cobro_clase = excluded.permite_cobro_clase,
  precio_clase_default = excluded.precio_clase_default,
  activa = excluded.activa;

insert into public.categorias (id, nombre, rama, edad_min, edad_max, activa)
values
  ('22222222-2222-4222-8222-222222222201', 'Baby / Iniciación', 'Mixta', 5, 7, true),
  ('22222222-2222-4222-8222-222222222202', 'Infantil', 'Mixta', 8, 11, true),
  ('22222222-2222-4222-8222-222222222203', 'Pasarela', 'Mixta', 12, 13, true),
  ('22222222-2222-4222-8222-222222222204', 'Cadete', 'Mixta', 14, 15, true),
  ('22222222-2222-4222-8222-222222222205', 'Juvenil', 'Mixta', 16, 18, true),
  ('22222222-2222-4222-8222-222222222206', 'Libre', 'Mixta', 19, 39, true),
  ('22222222-2222-4222-8222-222222222207', 'Veteranos', 'Mixta', 40, 79, true),
  ('22222222-2222-4222-8222-222222222208', 'Masters 80+', 'Mixta', 80, 110, true)
on conflict (nombre, rama) do nothing;

-- ----------------------------------------------------------------------------
-- NOTA: Trigger updated_at simple para alumnos
-- ----------------------------------------------------------------------------
create or replace function public.set_alumnos_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_alumnos_updated_at on public.alumnos;
create trigger trg_alumnos_updated_at
  before update on public.alumnos
  for each row
  execute function public.set_alumnos_updated_at();

-- ----------------------------------------------------------------------------
-- RPC ATÓMICA OPCIONAL PARA VENTAS DE TIENDA (SECURITY INVOKER -> respeta RLS)
-- ----------------------------------------------------------------------------
create or replace function public.registrar_venta_tienda(
  p_movimiento_id uuid,
  p_fecha date,
  p_producto_id uuid,
  p_sede_id uuid,
  p_alumno_id uuid,
  p_cantidad integer,
  p_metodo_pago text,
  p_concepto text
)
returns public.movimientos_finanzas
language plpgsql
security invoker
as $$
declare
  v_producto public.productos_tienda;
  v_mov public.movimientos_finanzas;
begin
  if p_cantidad <= 0 then
    raise exception 'La cantidad debe ser mayor a 0';
  end if;

  update public.productos_tienda
     set stock_actual = stock_actual - p_cantidad
   where id = p_producto_id
     and stock_actual >= p_cantidad
  returning * into v_producto;

  if not found then
    raise exception 'Stock insuficiente o producto no encontrado';
  end if;

  insert into public.movimientos_finanzas (
    id, fecha, tipo, origen, sede_id, alumno_id, producto_id, cantidad,
    concepto, monto_total, metodo_pago
  )
  values (
    coalesce(p_movimiento_id, gen_random_uuid()),
    p_fecha,
    'Ingreso',
    'Tienda',
    p_sede_id,
    p_alumno_id,
    p_producto_id,
    p_cantidad,
    coalesce(nullif(trim(p_concepto), ''), 'Venta Tienda: ' || v_producto.nombre || ' x' || p_cantidad),
    v_producto.precio_venta * p_cantidad,
    p_metodo_pago
  )
  returning * into v_mov;

  return v_mov;
end;
$$;
