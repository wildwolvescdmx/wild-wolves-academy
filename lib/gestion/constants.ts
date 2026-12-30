import type {
  Categoria,
  CategoriaProducto,
  GestionDatabase,
  GestionTableName,
  MetodoPago,
  OrigenMovimiento,
  PeriodoFinanzas,
  RamaCategoria,
  Sede,
} from './types';

export const AUTHORIZED_ADMIN_EMAIL = 'wildwolvescdmx@gmail.com';

export const STORAGE_KEYS = {
  DB: 'ww_gestion_db_v1',
  PENDING_OPS: 'ww_gestion_pending_ops_v1',
  LAST_SYNC: 'ww_gestion_last_sync_v1',
  SELECTED_SEDE: 'ww_gestion_selected_sede_v1',
} as const;

export const OFFICIAL_LOGOS = {
  lobo: '/logos/logo-lobo.png',
  wordmark: '/logos/logo-wild-wolves.png',
  huella: '/logos/logo-huella.png',
  cdmx: '/logos/logo-cdmx.png',
  gam: '/logos/logo-gam.png',
  edomex: '/logos/logo-edomex.png',
} as const;

export const SEDE_IDS = {
  EDEN_JUVENTINO_ROSAS: '11111111-1111-4111-8111-111111111101',
  EL_TENAYO: '11111111-1111-4111-8111-111111111102',
} as const;

export const DEFAULT_SEDES: Sede[] = [
  {
    id: SEDE_IDS.EDEN_JUVENTINO_ROSAS,
    nombre: 'EDEN Juventino Rosas',
    estado_region: 'CDMX / GAM',
    permite_cobro_clase: false,
    precio_clase_default: 0,
    activa: true,
  },
  {
    id: SEDE_IDS.EL_TENAYO,
    nombre: 'El Tenayo (Tlalnepantla)',
    estado_region: 'EDOMEX',
    permite_cobro_clase: true,
    precio_clase_default: 40,
    activa: true,
  },
];

export const DEFAULT_CATEGORIAS: Categoria[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    nombre: 'Baby / Iniciación',
    rama: 'Mixta',
    edad_min: 5,
    edad_max: 7,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    nombre: 'Infantil',
    rama: 'Mixta',
    edad_min: 8,
    edad_max: 11,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    nombre: 'Pasarela',
    rama: 'Mixta',
    edad_min: 12,
    edad_max: 13,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    nombre: 'Cadete',
    rama: 'Mixta',
    edad_min: 14,
    edad_max: 15,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    nombre: 'Juvenil',
    rama: 'Mixta',
    edad_min: 16,
    edad_max: 18,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    nombre: 'Libre',
    rama: 'Mixta',
    edad_min: 19,
    edad_max: 39,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    nombre: 'Veteranos',
    rama: 'Mixta',
    edad_min: 40,
    edad_max: 79,
    activa: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    nombre: 'Masters 80+',
    rama: 'Mixta',
    edad_min: 80,
    edad_max: 110,
    activa: true,
  },
];

export const EMPTY_DATABASE: GestionDatabase = {
  sedes: DEFAULT_SEDES,
  categorias: DEFAULT_CATEGORIAS,
  alumnos: [],
  asistencias: [],
  productos_tienda: [],
  movimientos_finanzas: [],
};

export const TABLE_ORDER: GestionTableName[] = [
  'sedes',
  'categorias',
  'alumnos',
  'productos_tienda',
  'asistencias',
  'movimientos_finanzas',
];

export const TABLE_LABELS: Record<GestionTableName, string> = {
  sedes: 'Sedes',
  categorias: 'Categorías',
  alumnos: 'Alumnos',
  asistencias: 'Asistencias',
  productos_tienda: 'Productos Tienda',
  movimientos_finanzas: 'Movimientos Finanzas',
};

export const RAMAS: RamaCategoria[] = ['Femenil', 'Varonil', 'Mixta'];

export const CATEGORIAS_PRODUCTO: CategoriaProducto[] = [
  'Uniformes',
  'Balones',
  'Cuerdas',
  'Paracaídas',
  'Polainas',
  'Accesorios',
  'Bebidas',
];

export const METODOS_PAGO_COBRO: MetodoPago[] = ['Efectivo', 'Transferencia', 'Pendiente'];
export const METODOS_PAGO_TIENDA: MetodoPago[] = ['Efectivo', 'Transferencia'];
export const METODOS_PAGO_TODOS: MetodoPago[] = [
  'Efectivo',
  'Transferencia',
  'Gratis',
  'Pendiente',
];

export const ORIGENES_INGRESO: OrigenMovimiento[] = [
  'Clase El Tenayo',
  'Tienda',
  'Mensualidad',
  'Otro',
];

export const ORIGENES_EGRESO: OrigenMovimiento[] = ['Gasto Operativo', 'Tienda', 'Otro'];

export const PERIODOS_FINANZAS: Array<{
  id: PeriodoFinanzas;
  label: string;
  shortLabel: string;
}> = [
  { id: 'dia', label: 'Día', shortLabel: 'Día' },
  { id: 'semana', label: 'Semana', shortLabel: 'Sem' },
  { id: 'mes', label: 'Mes', shortLabel: 'Mes' },
  { id: 'trimestre', label: 'Trimestre (3 meses)', shortLabel: '3M' },
  { id: 'semestre', label: 'Semestre (6 meses)', shortLabel: '6M' },
  { id: 'nueve_meses', label: '9 Meses', shortLabel: '9M' },
  { id: 'anio', label: 'Año (12 meses)', shortLabel: '12M' },
];

export const PALETTE = {
  bg: '#0B0F19',
  surface: '#111827',
  cyan: '#00D8FF',
  orange: '#FF6B00',
  magenta: '#E6007E',
  white: '#FFFFFF',
} as const;

export const CLASS_PRICE_PRESETS = [40, 50] as const;
export const DEFAULT_STOCK_MINIMO = 5;
