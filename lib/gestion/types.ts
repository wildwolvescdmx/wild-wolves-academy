export type EstadoRegion = 'CDMX / GAM' | 'EDOMEX';
export type RamaCategoria = 'Femenil' | 'Varonil' | 'Mixta';
export type MetodoPago = 'Efectivo' | 'Transferencia' | 'Gratis' | 'Pendiente';
export type CategoriaProducto =
  | 'Uniformes'
  | 'Balones'
  | 'Cuerdas'
  | 'Paracaídas'
  | 'Polainas'
  | 'Accesorios'
  | 'Bebidas';
export type TipoMovimiento = 'Ingreso' | 'Egreso';
export type OrigenMovimiento =
  | 'Clase El Tenayo'
  | 'Tienda'
  | 'Mensualidad'
  | 'Gasto Operativo'
  | 'Otro';

export type PeriodoFinanzas =
  | 'dia'
  | 'semana'
  | 'mes'
  | 'trimestre'
  | 'semestre'
  | 'nueve_meses'
  | 'anio';

export type GestionTab =
  | 'dashboard'
  | 'alumnos'
  | 'asistencia'
  | 'tienda'
  | 'finanzas'
  | 'reportes'
  | 'respaldos';

export type GestionTableName =
  | 'sedes'
  | 'categorias'
  | 'alumnos'
  | 'asistencias'
  | 'productos_tienda'
  | 'movimientos_finanzas';

export interface Sede {
  id: string;
  nombre: string;
  estado_region: EstadoRegion;
  permite_cobro_clase: boolean;
  precio_clase_default: number;
  activa: boolean;
  created_at?: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  rama: RamaCategoria;
  edad_min: number;
  edad_max: number;
  activa: boolean;
  created_at?: string;
}

export interface Alumno {
  id: string;
  sede_id: string;
  categoria_id: string;
  nombre_completo: string;
  edad: number | null;
  fecha_nacimiento: string | null;
  telefono_alumno: string;
  nombre_padre_tutor: string;
  telefono_padre_tutor: string;
  notas_medicas_o_emergencia: string;
  activo: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Asistencia {
  id: string;
  alumno_id: string;
  sede_id: string;
  categoria_id: string;
  fecha: string; // YYYY-MM-DD
  presente: boolean;
  pagado: boolean;
  monto_cobrado: number;
  metodo_pago: MetodoPago;
  notas: string;
  created_at?: string;
}

export interface ProductoTienda {
  id: string;
  nombre: string;
  categoria_producto: CategoriaProducto;
  precio_costo: number;
  precio_venta: number;
  stock_actual: number;
  stock_minimo: number;
  sede_asignada: string | null; // null = General
  activo: boolean;
  created_at?: string;
}

export interface MovimientoFinanza {
  id: string;
  fecha: string; // YYYY-MM-DD
  tipo: TipoMovimiento;
  origen: OrigenMovimiento;
  sede_id: string | null;
  alumno_id: string | null;
  producto_id: string | null;
  asistencia_id?: string | null;
  cantidad: number;
  concepto: string;
  monto_total: number;
  metodo_pago: MetodoPago;
  created_at?: string;
}

export interface GestionDatabase {
  sedes: Sede[];
  categorias: Categoria[];
  alumnos: Alumno[];
  asistencias: Asistencia[];
  productos_tienda: ProductoTienda[];
  movimientos_finanzas: MovimientoFinanza[];
}

export interface PendingSyncOp {
  opId: string;
  table: GestionTableName;
  action: 'upsert' | 'delete';
  recordId: string;
  payload?: Record<string, unknown>;
  createdAt: string;
  retries: number;
  lastError?: string;
}

export interface GestionBackupFile {
  schema_version: '1.0';
  app: 'wild-wolves-gestion';
  exported_at: string;
  tables: GestionDatabase;
}

export interface PeriodRange {
  id: PeriodoFinanzas;
  label: string;
  shortLabel: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  rangeLabel: string;
}

export interface SyncResult {
  success: boolean;
  pushed: number;
  failed: number;
  pulled: boolean;
  message: string;
  errors: string[];
}
