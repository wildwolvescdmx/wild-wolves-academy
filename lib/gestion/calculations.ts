import type {
  Alumno,
  Asistencia,
  Categoria,
  GestionDatabase,
  MovimientoFinanza,
  PeriodRange,
  PeriodoFinanzas,
  ProductoTienda,
  Sede,
} from './types';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Returns YYYY-MM-DD in local device time (avoids UTC shift in Mexico). */
export function getTodayLocal(): string {
  const now = new Date();
  return formatDateYmd(now);
}

export function formatDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(ymd: string): Date {
  const clean = (ymd || '').slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
}

export function formatShortDateEs(ymd: string): string {
  const d = parseLocalDate(ymd);
  return d.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrencyMXN(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function calculateAgeFromBirthDate(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  const dob = parseLocalDate(birthDate);
  const today = parseLocalDate(getTodayLocal());
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

export function getEffectiveAge(alumno: Alumno): number | null {
  if (typeof alumno.edad === 'number' && Number.isFinite(alumno.edad) && alumno.edad >= 0) {
    return alumno.edad;
  }
  return calculateAgeFromBirthDate(alumno.fecha_nacimiento);
}

export function getAgeGroup(edad: number | null): 'Niños (0-11)' | 'Jóvenes (12-17)' | 'Adultos (18+)' | 'Sin edad' {
  if (edad === null) return 'Sin edad';
  if (edad <= 11) return 'Niños (0-11)';
  if (edad <= 17) return 'Jóvenes (12-17)';
  return 'Adultos (18+)';
}

export function normalizeMexicanPhone(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `52${digits}`;
  if (digits.length === 12 && digits.startsWith('52')) return digits;
  if (digits.length === 13 && digits.startsWith('521')) return `52${digits.slice(3)}`;
  return digits;
}

export function buildWhatsAppLink(phone?: string | null, message?: string): string | null {
  const normalized = normalizeMexicanPhone(phone);
  if (!normalized || normalized.length < 10) return null;
  const base = `https://wa.me/${normalized}`;
  if (message && message.trim()) {
    return `${base}?text=${encodeURIComponent(message.trim())}`;
  }
  return base;
}

export function getPeriodRange(periodo: PeriodoFinanzas, refYmd: string): PeriodRange {
  const ref = parseLocalDate(refYmd);
  let start = new Date(ref);
  let end = new Date(ref);
  let label = 'Día';
  let shortLabel = 'Día';

  if (periodo === 'dia') {
    label = 'Día';
    shortLabel = 'Día';
  } else if (periodo === 'semana') {
    // Monday to Sunday (Mexico standard)
    const dayOfWeek = ref.getDay(); // 0=Sun, 1=Mon
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + diffToMonday, 12);
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 12);
    label = 'Semana';
    shortLabel = 'Semana';
  } else {
    const monthsBackMap: Record<Exclude<PeriodoFinanzas, 'dia' | 'semana'>, number> = {
      mes: 0,
      trimestre: 2,
      semestre: 5,
      nueve_meses: 8,
      anio: 11,
    };
    const labelMap: Record<Exclude<PeriodoFinanzas, 'dia' | 'semana'>, string> = {
      mes: 'Mes',
      trimestre: 'Trimestre (3 meses)',
      semestre: 'Semestre (6 meses)',
      nueve_meses: '9 Meses',
      anio: 'Año (12 meses)',
    };
    const back = monthsBackMap[periodo];
    start = new Date(ref.getFullYear(), ref.getMonth() - back, 1, 12);
    end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0, 12);
    label = labelMap[periodo];
    shortLabel = label;
  }

  const startDate = formatDateYmd(start);
  const endDate = formatDateYmd(end);
  const rangeLabel =
    startDate === endDate
      ? formatShortDateEs(startDate)
      : `${formatShortDateEs(startDate)} – ${formatShortDateEs(endDate)}`;

  return { id: periodo, label, shortLabel, startDate, endDate, rangeLabel };
}

export function isDateInRange(ymd: string, start: string, end: string): boolean {
  const clean = (ymd || '').slice(0, 10);
  return clean >= start && clean <= end;
}

export function filterBySede<T extends { sede_id: string | null }>(
  items: T[],
  selectedSedeId: string
): T[] {
  if (selectedSedeId === 'all') return items;
  return items.filter((item) => item.sede_id === selectedSedeId);
}

export function getSedeMap(sedes: Sede[]): Map<string, Sede> {
  return new Map(sedes.map((s) => [s.id, s]));
}

export function getCategoriaMap(categorias: Categoria[]): Map<string, Categoria> {
  return new Map(categorias.map((c) => [c.id, c]));
}

export function getAlumnoMap(alumnos: Alumno[]): Map<string, Alumno> {
  return new Map(alumnos.map((a) => [a.id, a]));
}

export function getProductoMap(productos: ProductoTienda[]): Map<string, ProductoTienda> {
  return new Map(productos.map((p) => [p.id, p]));
}

export function getProductMargin(producto: ProductoTienda): {
  gananciaUnitaria: number;
  margenPct: number;
} {
  const gananciaUnitaria = Number(producto.precio_venta) - Number(producto.precio_costo);
  const margenPct =
    Number(producto.precio_venta) > 0
      ? (gananciaUnitaria / Number(producto.precio_venta)) * 100
      : 0;
  return { gananciaUnitaria, margenPct };
}

export function isLowStock(producto: ProductoTienda): boolean {
  const threshold = Number.isFinite(producto.stock_minimo) ? producto.stock_minimo : 5;
  return producto.activo && producto.stock_actual <= threshold;
}

export interface PendingDebtItem {
  asistencia: Asistencia;
  alumnoNombre: string;
  sedeNombre: string;
  montoAdeudado: number;
}

export function computePendingDebts(
  db: GestionDatabase,
  selectedSedeId: string
): PendingDebtItem[] {
  const sedeMap = getSedeMap(db.sedes);
  const alumnoMap = getAlumnoMap(db.alumnos);
  const items: PendingDebtItem[] = [];

  for (const a of db.asistencias) {
    if (!a.presente) continue;
    if (selectedSedeId !== 'all' && a.sede_id !== selectedSedeId) continue;
    const sede = sedeMap.get(a.sede_id);
    // CRITICAL: Free venues (e.g., EDEN Juventino Rosas) NEVER generate debt alerts
    if (!sede || !sede.permite_cobro_clase) continue;

    const isPending = a.metodo_pago === 'Pendiente' || !a.pagado;
    if (!isPending) continue;

    const montoAdeudado =
      Number(a.monto_cobrado) > 0 ? Number(a.monto_cobrado) : Number(sede.precio_clase_default);
    items.push({
      asistencia: a,
      alumnoNombre: alumnoMap.get(a.alumno_id)?.nombre_completo || 'Alumno eliminado',
      sedeNombre: sede.nombre,
      montoAdeudado,
    });
  }

  return items.sort((x, y) => y.asistencia.fecha.localeCompare(x.asistencia.fecha));
}

export interface DashboardKPIs {
  alumnosActivos: number;
  asistenciasHoy: number;
  faltasHoy: number;
  ingresosHoyTotal: number;
  ingresosHoyClases: number;
  ingresosHoyTienda: number;
  ingresosHoyOtros: number;
  egresosHoy: number;
  adeudosCount: number;
  adeudosMonto: number;
  bajoStockProductos: ProductoTienda[];
}

export function computeDashboardKPIs(
  db: GestionDatabase,
  selectedSedeId: string,
  todayYmd: string
): DashboardKPIs {
  const alumnosActivos = db.alumnos.filter(
    (a) => a.activo && (selectedSedeId === 'all' || a.sede_id === selectedSedeId)
  ).length;

  const asistenciasHoyList = db.asistencias.filter(
    (a) => a.fecha === todayYmd && (selectedSedeId === 'all' || a.sede_id === selectedSedeId)
  );
  const asistenciasHoy = asistenciasHoyList.filter((a) => a.presente).length;
  const faltasHoy = asistenciasHoyList.filter((a) => !a.presente).length;

  const movsHoy = db.movimientos_finanzas.filter(
    (m) => m.fecha === todayYmd && (selectedSedeId === 'all' || m.sede_id === selectedSedeId)
  );

  let ingresosHoyClases = 0;
  let ingresosHoyTienda = 0;
  let ingresosHoyOtros = 0;
  let egresosHoy = 0;

  for (const m of movsHoy) {
    const val = Number(m.monto_total) || 0;
    if (m.tipo === 'Ingreso') {
      if (m.origen === 'Clase El Tenayo') ingresosHoyClases += val;
      else if (m.origen === 'Tienda') ingresosHoyTienda += val;
      else ingresosHoyOtros += val;
    } else {
      egresosHoy += val;
    }
  }

  const debts = computePendingDebts(db, selectedSedeId);
  const adeudosMonto = debts.reduce((sum, d) => sum + d.montoAdeudado, 0);

  const bajoStockProductos = db.productos_tienda.filter((p) => {
    if (!isLowStock(p)) return false;
    if (selectedSedeId === 'all') return true;
    return p.sede_asignada === null || p.sede_asignada === selectedSedeId;
  });

  return {
    alumnosActivos,
    asistenciasHoy,
    faltasHoy,
    ingresosHoyTotal: ingresosHoyClases + ingresosHoyTienda + ingresosHoyOtros,
    ingresosHoyClases,
    ingresosHoyTienda,
    ingresosHoyOtros,
    egresosHoy,
    adeudosCount: debts.length,
    adeudosMonto,
    bajoStockProductos,
  };
}

export interface FinancialSummary {
  range: PeriodRange;
  ingresosTotal: number;
  egresosTotal: number;
  gananciaNeta: number;
  clasesTenayo: number;
  ventasTienda: number;
  mensualidadesYOtros: number;
  movimientos: MovimientoFinanza[];
  chartSeries: Array<{
    periodo: string;
    clases: number;
    tienda: number;
    otros: number;
    egresos: number;
    neto: number;
  }>;
}

export function computeFinancialSummary(
  db: GestionDatabase,
  periodo: PeriodoFinanzas,
  refYmd: string,
  selectedSedeId: string
): FinancialSummary {
  const range = getPeriodRange(periodo, refYmd);

  const movimientos = db.movimientos_finanzas
    .filter((m) => {
      if (!isDateInRange(m.fecha, range.startDate, range.endDate)) return false;
      if (selectedSedeId !== 'all' && m.sede_id !== selectedSedeId) return false;
      return true;
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  let clasesTenayo = 0;
  let ventasTienda = 0;
  let mensualidadesYOtros = 0;
  let egresosTotal = 0;

  for (const m of movimientos) {
    const val = Number(m.monto_total) || 0;
    if (m.tipo === 'Ingreso') {
      if (m.origen === 'Clase El Tenayo') clasesTenayo += val;
      else if (m.origen === 'Tienda') ventasTienda += val;
      else mensualidadesYOtros += val;
    } else {
      egresosTotal += val;
    }
  }

  const ingresosTotal = clasesTenayo + ventasTienda + mensualidadesYOtros;
  const gananciaNeta = ingresosTotal - egresosTotal;

  // Build time series buckets (daily for dia/semana/mes, monthly for 3m/6m/9m/12m)
  const bucketMap = new Map<
    string,
    { label: string; clases: number; tienda: number; otros: number; egresos: number }
  >();

  const useMonthlyBuckets =
    periodo === 'trimestre' ||
    periodo === 'semestre' ||
    periodo === 'nueve_meses' ||
    periodo === 'anio';

  if (useMonthlyBuckets) {
    const start = parseLocalDate(range.startDate);
    const end = parseLocalDate(range.endDate);
    const cur = new Date(start.getFullYear(), start.getMonth(), 1, 12);
    while (cur <= end) {
      const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
      const label = cur.toLocaleDateString('es-MX', { month: 'short', year: '2-digit' });
      bucketMap.set(key, { label, clases: 0, tienda: 0, otros: 0, egresos: 0 });
      cur.setMonth(cur.getMonth() + 1);
    }
  } else if (periodo === 'semana') {
    const start = parseLocalDate(range.startDate);
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12);
      const key = formatDateYmd(d);
      const label = d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
      bucketMap.set(key, { label, clases: 0, tienda: 0, otros: 0, egresos: 0 });
    }
  } else if (periodo === 'dia') {
    const d = parseLocalDate(range.startDate);
    const key = formatDateYmd(d);
    const label = d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
    bucketMap.set(key, { label, clases: 0, tienda: 0, otros: 0, egresos: 0 });
  } else {
    // mes: group by day-of-month only where movements exist or week blocks (Sem 1..5)
    for (let w = 1; w <= 5; w += 1) {
      bucketMap.set(`W${w}`, {
        label: `Sem ${w}`,
        clases: 0,
        tienda: 0,
        otros: 0,
        egresos: 0,
      });
    }
  }

  for (const m of movimientos) {
    let key = m.fecha.slice(0, 10);
    if (useMonthlyBuckets) {
      key = m.fecha.slice(0, 7);
    } else if (periodo === 'mes') {
      const day = Number(m.fecha.slice(8, 10)) || 1;
      const w = Math.min(5, Math.ceil(day / 7));
      key = `W${w}`;
    }

    const bucket = bucketMap.get(key);
    if (!bucket) continue;
    const val = Number(m.monto_total) || 0;
    if (m.tipo === 'Ingreso') {
      if (m.origen === 'Clase El Tenayo') bucket.clases += val;
      else if (m.origen === 'Tienda') bucket.tienda += val;
      else bucket.otros += val;
    } else {
      bucket.egresos += val;
    }
  }

  const chartSeries = Array.from(bucketMap.values()).map((b) => ({
    periodo: b.label,
    clases: b.clases,
    tienda: b.tienda,
    otros: b.otros,
    egresos: b.egresos,
    neto: b.clases + b.tienda + b.otros - b.egresos,
  }));

  return {
    range,
    ingresosTotal,
    egresosTotal,
    gananciaNeta,
    clasesTenayo,
    ventasTienda,
    mensualidadesYOtros,
    movimientos,
    chartSeries,
  };
}

export interface FullReportSummary {
  totalActivos: number;
  totalInactivos: number;
  porSede: Array<{ nombre: string; region: string; cantidad: number }>;
  porCategoria: Array<{ nombre: string; rama: string; cantidad: number }>;
  porRama: Array<{ rama: string; cantidad: number }>;
  distribucionEdades: Array<{ grupo: string; cantidad: number }>;
  asistenciasTotalRegistros: number;
  asistenciasPresentes: number;
  asistenciasFaltas: number;
  asistenciaTasaPct: number;
  cobradoClasesPeriodo: number;
  pendienteClasesPeriodo: number;
  finanzas: FinancialSummary;
  directorio: Array<{
    nombre: string;
    sede: string;
    categoria: string;
    rama: string;
    edad: string;
    telefonoAlumno: string;
    nombreTutor: string;
    telefonoTutor: string;
    estado: string;
  }>;
}

export function computeFullReport(
  db: GestionDatabase,
  periodo: PeriodoFinanzas,
  refYmd: string,
  selectedSedeId: string
): FullReportSummary {
  const sedeMap = getSedeMap(db.sedes);
  const catMap = getCategoriaMap(db.categorias);
  const range = getPeriodRange(periodo, refYmd);

  const alumnosFiltrados = db.alumnos.filter(
    (a) => selectedSedeId === 'all' || a.sede_id === selectedSedeId
  );
  const activos = alumnosFiltrados.filter((a) => a.activo);
  const inactivos = alumnosFiltrados.filter((a) => !a.activo);

  const porSedeMap = new Map<string, { nombre: string; region: string; cantidad: number }>();
  for (const s of db.sedes) {
    if (selectedSedeId !== 'all' && s.id !== selectedSedeId) continue;
    porSedeMap.set(s.id, { nombre: s.nombre, region: s.estado_region, cantidad: 0 });
  }
  const porCatMap = new Map<string, { nombre: string; rama: string; cantidad: number }>();
  const porRamaMap = new Map<string, number>([
    ['Femenil', 0],
    ['Varonil', 0],
    ['Mixta', 0],
  ]);
  const edadesMap = new Map<string, number>([
    ['Niños (0-11)', 0],
    ['Jóvenes (12-17)', 0],
    ['Adultos (18+)', 0],
    ['Sin edad', 0],
  ]);

  for (const a of activos) {
    const s = porSedeMap.get(a.sede_id);
    if (s) s.cantidad += 1;

    const c = catMap.get(a.categoria_id);
    const catKey = a.categoria_id;
    const catEntry = porCatMap.get(catKey) || {
      nombre: c?.nombre || 'Sin categoría',
      rama: c?.rama || 'Mixta',
      cantidad: 0,
    };
    catEntry.cantidad += 1;
    porCatMap.set(catKey, catEntry);

    const ramaKey = c?.rama || 'Mixta';
    porRamaMap.set(ramaKey, (porRamaMap.get(ramaKey) || 0) + 1);

    const ageGroup = getAgeGroup(getEffectiveAge(a));
    edadesMap.set(ageGroup, (edadesMap.get(ageGroup) || 0) + 1);
  }

  const asistPeriodo = db.asistencias.filter((a) => {
    if (!isDateInRange(a.fecha, range.startDate, range.endDate)) return false;
    if (selectedSedeId !== 'all' && a.sede_id !== selectedSedeId) return false;
    return true;
  });

  const presentes = asistPeriodo.filter((a) => a.presente);
  const faltas = asistPeriodo.filter((a) => !a.presente);
  const tasa =
    asistPeriodo.length > 0 ? Math.round((presentes.length / asistPeriodo.length) * 100) : 0;

  let cobradoClasesPeriodo = 0;
  let pendienteClasesPeriodo = 0;
  for (const a of presentes) {
    const sede = sedeMap.get(a.sede_id);
    if (!sede?.permite_cobro_clase) continue;
    if (a.pagado && a.metodo_pago !== 'Pendiente') {
      cobradoClasesPeriodo += Number(a.monto_cobrado) || 0;
    } else {
      pendienteClasesPeriodo +=
        Number(a.monto_cobrado) > 0 ? Number(a.monto_cobrado) : Number(sede.precio_clase_default);
    }
  }

  const finanzas = computeFinancialSummary(db, periodo, refYmd, selectedSedeId);

  const directorio = alumnosFiltrados
    .slice()
    .sort((x, y) => x.nombre_completo.localeCompare(y.nombre_completo, 'es'))
    .map((a) => {
      const s = sedeMap.get(a.sede_id);
      const c = catMap.get(a.categoria_id);
      const age = getEffectiveAge(a);
      return {
        nombre: a.nombre_completo,
        sede: s ? `${s.nombre} (${s.estado_region})` : 'Sin sede',
        categoria: c?.nombre || 'Sin categoría',
        rama: c?.rama || '-',
        edad: age !== null ? String(age) : '-',
        telefonoAlumno: a.telefono_alumno || '-',
        nombreTutor: a.nombre_padre_tutor || '-',
        telefonoTutor: a.telefono_padre_tutor || '-',
        estado: a.activo ? 'Activo' : 'Baja',
      };
    });

  return {
    totalActivos: activos.length,
    totalInactivos: inactivos.length,
    porSede: Array.from(porSedeMap.values()),
    porCategoria: Array.from(porCatMap.values()).sort((x, y) => y.cantidad - x.cantidad),
    porRama: Array.from(porRamaMap.entries()).map(([rama, cantidad]) => ({ rama, cantidad })),
    distribucionEdades: Array.from(edadesMap.entries()).map(([grupo, cantidad]) => ({
      grupo,
      cantidad,
    })),
    asistenciasTotalRegistros: asistPeriodo.length,
    asistenciasPresentes: presentes.length,
    asistenciasFaltas: faltas.length,
    asistenciaTasaPct: tasa,
    cobradoClasesPeriodo,
    pendienteClasesPeriodo,
    finanzas,
    directorio,
  };
}
