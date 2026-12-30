import * as XLSX from 'xlsx';
import { TABLE_ORDER } from './constants';
import {
  computeFullReport,
  getAlumnoMap,
  getCategoriaMap,
  getProductMargin,
  getProductoMap,
  getSedeMap,
  getTodayLocal,
} from './calculations';
import type {
  GestionBackupFile,
  GestionDatabase,
  GestionTableName,
  PeriodoFinanzas,
} from './types';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildJsonBackupPayload(db: GestionDatabase): GestionBackupFile {
  return {
    schema_version: '1.0',
    app: 'wild-wolves-gestion',
    exported_at: new Date().toISOString(),
    tables: {
      sedes: db.sedes,
      categorias: db.categorias,
      alumnos: db.alumnos,
      asistencias: db.asistencias,
      productos_tienda: db.productos_tienda,
      movimientos_finanzas: db.movimientos_finanzas,
    },
  };
}

export function downloadJsonBackup(db: GestionDatabase): string {
  const payload = buildJsonBackupPayload(db);
  const filename = `wild-wolves-respaldo-${getTodayLocal()}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, filename);
  return filename;
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  exportedAt?: string;
  data?: GestionDatabase;
  counts?: Record<GestionTableName, number>;
}

export function parseAndValidateBackup(rawJson: string): BackupValidationResult {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'El archivo no contiene un JSON válido.' };
    }

    const tablesObj = (parsed.tables && typeof parsed.tables === 'object'
      ? parsed.tables
      : parsed) as Record<string, unknown>;

    const missing: string[] = [];
    for (const table of TABLE_ORDER) {
      if (!Array.isArray(tablesObj[table])) {
        missing.push(table);
      }
    }

    if (missing.length > 0) {
      return {
        valid: false,
        error: `Faltan las siguientes tablas en el respaldo: ${missing.join(', ')}.`,
      };
    }

    const data: GestionDatabase = {
      sedes: tablesObj.sedes as GestionDatabase['sedes'],
      categorias: tablesObj.categorias as GestionDatabase['categorias'],
      alumnos: tablesObj.alumnos as GestionDatabase['alumnos'],
      asistencias: tablesObj.asistencias as GestionDatabase['asistencias'],
      productos_tienda: tablesObj.productos_tienda as GestionDatabase['productos_tienda'],
      movimientos_finanzas: tablesObj.movimientos_finanzas as GestionDatabase['movimientos_finanzas'],
    };

    const counts: Record<GestionTableName, number> = {
      sedes: data.sedes.length,
      categorias: data.categorias.length,
      alumnos: data.alumnos.length,
      asistencias: data.asistencias.length,
      productos_tienda: data.productos_tienda.length,
      movimientos_finanzas: data.movimientos_finanzas.length,
    };

    return {
      valid: true,
      exportedAt: typeof parsed.exported_at === 'string' ? parsed.exported_at : undefined,
      data,
      counts,
    };
  } catch {
    return {
      valid: false,
      error: 'No se pudo leer el archivo JSON. Verifica que no esté dañado.',
    };
  }
}

export function buildExcelWorkbook(
  db: GestionDatabase,
  periodo: PeriodoFinanzas = 'mes',
  refYmd: string = getTodayLocal(),
  selectedSedeId = 'all'
): XLSX.WorkBook {
  const sedeMap = getSedeMap(db.sedes);
  const catMap = getCategoriaMap(db.categorias);
  const alumnoMap = getAlumnoMap(db.alumnos);
  const productoMap = getProductoMap(db.productos_tienda);
  const report = computeFullReport(db, periodo, refYmd, selectedSedeId);

  // Sheet 1: Alumnos
  const alumnosRows = db.alumnos.map((a) => {
    const sede = sedeMap.get(a.sede_id);
    const cat = catMap.get(a.categoria_id);
    return {
      Nombre_Completo: a.nombre_completo,
      Sede: sede?.nombre || '',
      Estado_Region: sede?.estado_region || '',
      Categoria: cat?.nombre || '',
      Rama: cat?.rama || '',
      Edad: a.edad ?? '',
      Fecha_Nacimiento: a.fecha_nacimiento || '',
      Telefono_Alumno: a.telefono_alumno || '',
      Nombre_Padre_Tutor: a.nombre_padre_tutor || '',
      Telefono_Padre_Tutor: a.telefono_padre_tutor || '',
      Notas_Medicas_Emergencia: a.notas_medicas_o_emergencia || '',
      Activo: a.activo ? 'Sí' : 'No',
    };
  });

  // Sheet 2: Asistencias
  const asistenciasRows = db.asistencias
    .slice()
    .sort((x, y) => y.fecha.localeCompare(x.fecha))
    .map((as) => {
      const alumno = alumnoMap.get(as.alumno_id);
      const sede = sedeMap.get(as.sede_id);
      const cat = catMap.get(as.categoria_id);
      return {
        Fecha: as.fecha,
        Alumno: alumno?.nombre_completo || '',
        Sede: sede?.nombre || '',
        Region: sede?.estado_region || '',
        Categoria: cat?.nombre || '',
        Presente: as.presente ? 'Presente' : 'Falta',
        Pagado: as.pagado ? 'Sí' : 'No',
        Monto_Cobrado_MXN: Number(as.monto_cobrado) || 0,
        Metodo_Pago: as.metodo_pago,
        Notas: as.notas || '',
      };
    });

  // Sheet 3: Tienda
  const tiendaRows = db.productos_tienda.map((p) => {
    const { gananciaUnitaria, margenPct } = getProductMargin(p);
    const sede = p.sede_asignada ? sedeMap.get(p.sede_asignada) : null;
    return {
      Producto: p.nombre,
      Categoria: p.categoria_producto,
      Sede_Asignada: sede ? sede.nombre : 'General',
      Precio_Costo_MXN: Number(p.precio_costo) || 0,
      Precio_Venta_MXN: Number(p.precio_venta) || 0,
      Ganancia_Unitaria_MXN: Number(gananciaUnitaria.toFixed(2)),
      Margen_Pct: `${margenPct.toFixed(1)}%`,
      Stock_Actual: p.stock_actual,
      Stock_Minimo: p.stock_minimo,
      Activo: p.activo ? 'Sí' : 'No',
    };
  });

  // Sheet 4: Finanzas
  const finanzasRows = db.movimientos_finanzas
    .slice()
    .sort((x, y) => y.fecha.localeCompare(x.fecha))
    .map((m) => {
      const sede = m.sede_id ? sedeMap.get(m.sede_id) : null;
      const alumno = m.alumno_id ? alumnoMap.get(m.alumno_id) : null;
      const producto = m.producto_id ? productoMap.get(m.producto_id) : null;
      return {
        Fecha: m.fecha,
        Tipo: m.tipo,
        Origen: m.origen,
        Sede: sede?.nombre || 'General',
        Concepto: m.concepto,
        Alumno: alumno?.nombre_completo || '',
        Producto: producto?.nombre || '',
        Cantidad: m.cantidad,
        Monto_Total_MXN: Number(m.monto_total) || 0,
        Metodo_Pago: m.metodo_pago,
      };
    });

  // Sheet 5: Resumen_Informe
  const resumenRows: Array<{ Seccion: string; Concepto: string; Valor: string | number }> = [
    { Seccion: 'General', Concepto: 'Fecha generación', Valor: getTodayLocal() },
    { Seccion: 'General', Concepto: 'Periodo analizado', Valor: `${report.finanzas.range.label} (${report.finanzas.range.rangeLabel})` },
    { Seccion: 'Alumnos', Concepto: 'Total activos', Valor: report.totalActivos },
    { Seccion: 'Alumnos', Concepto: 'Total baja lógica', Valor: report.totalInactivos },
    ...report.porSede.map((s) => ({
      Seccion: 'Por Sede',
      Concepto: `${s.nombre} (${s.region})`,
      Valor: s.cantidad,
    })),
    ...report.porCategoria.map((c) => ({
      Seccion: 'Por Categoría',
      Concepto: `${c.nombre} (${c.rama})`,
      Valor: c.cantidad,
    })),
    ...report.porRama.map((r) => ({
      Seccion: 'Por Rama',
      Concepto: r.rama,
      Valor: r.cantidad,
    })),
    ...report.distribucionEdades.map((e) => ({
      Seccion: 'Edades',
      Concepto: e.grupo,
      Valor: e.cantidad,
    })),
    { Seccion: 'Asistencias Periodo', Concepto: 'Presentes', Valor: report.asistenciasPresentes },
    { Seccion: 'Asistencias Periodo', Concepto: 'Faltas', Valor: report.asistenciasFaltas },
    { Seccion: 'Asistencias Periodo', Concepto: 'Tasa asistencia (%)', Valor: report.asistenciaTasaPct },
    { Seccion: 'Finanzas Periodo', Concepto: 'Ingresos Clases El Tenayo (MXN)', Valor: report.finanzas.clasesTenayo },
    { Seccion: 'Finanzas Periodo', Concepto: 'Ingresos Ventas Tienda (MXN)', Valor: report.finanzas.ventasTienda },
    { Seccion: 'Finanzas Periodo', Concepto: 'Otros Ingresos / Mensualidad (MXN)', Valor: report.finanzas.mensualidadesYOtros },
    { Seccion: 'Finanzas Periodo', Concepto: 'Total Ingresos (MXN)', Valor: report.finanzas.ingresosTotal },
    { Seccion: 'Finanzas Periodo', Concepto: 'Total Egresos (MXN)', Valor: report.finanzas.egresosTotal },
    { Seccion: 'Finanzas Periodo', Concepto: 'Ganancia Neta (MXN)', Valor: report.finanzas.gananciaNeta },
  ];

  const wb = XLSX.utils.book_new();

  const appendStyledSheet = (name: string, rows: Record<string, unknown>[], emptyHeaders: string[]) => {
    const ws =
      rows.length > 0
        ? XLSX.utils.json_to_sheet(rows)
        : XLSX.utils.aoa_to_sheet([emptyHeaders]);
    const keys = rows.length > 0 ? Object.keys(rows[0]) : emptyHeaders;
    ws['!cols'] = keys.map((k) => {
      let maxLen = k.length + 2;
      for (const row of rows.slice(0, 200)) {
        const len = String(row[k] ?? '').length;
        if (len + 2 > maxLen) maxLen = len + 2;
      }
      return { wch: Math.min(44, Math.max(12, maxLen)) };
    });
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  appendStyledSheet('Alumnos', alumnosRows, [
    'Nombre_Completo',
    'Sede',
    'Estado_Region',
    'Categoria',
    'Rama',
    'Edad',
    'Fecha_Nacimiento',
    'Telefono_Alumno',
    'Nombre_Padre_Tutor',
    'Telefono_Padre_Tutor',
    'Notas_Medicas_Emergencia',
    'Activo',
  ]);
  appendStyledSheet('Asistencias', asistenciasRows, [
    'Fecha',
    'Alumno',
    'Sede',
    'Region',
    'Categoria',
    'Presente',
    'Pagado',
    'Monto_Cobrado_MXN',
    'Metodo_Pago',
    'Notas',
  ]);
  appendStyledSheet('Tienda', tiendaRows, [
    'Producto',
    'Categoria',
    'Sede_Asignada',
    'Precio_Costo_MXN',
    'Precio_Venta_MXN',
    'Ganancia_Unitaria_MXN',
    'Margen_Pct',
    'Stock_Actual',
    'Stock_Minimo',
    'Activo',
  ]);
  appendStyledSheet('Finanzas', finanzasRows, [
    'Fecha',
    'Tipo',
    'Origen',
    'Sede',
    'Concepto',
    'Alumno',
    'Producto',
    'Cantidad',
    'Monto_Total_MXN',
    'Metodo_Pago',
  ]);
  appendStyledSheet('Resumen_Informe', resumenRows, ['Seccion', 'Concepto', 'Valor']);

  return wb;
}

export function exportFullExcel(
  db: GestionDatabase,
  periodo: PeriodoFinanzas = 'mes',
  refYmd: string = getTodayLocal(),
  selectedSedeId = 'all'
): string {
  const wb = buildExcelWorkbook(db, periodo, refYmd, selectedSedeId);
  const filename = `wild-wolves-reporte-${periodo}-${getTodayLocal()}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

export function exportTableToCsv(
  tableName: GestionTableName,
  rows: Record<string, unknown>[]
): string {
  const ws =
    rows.length > 0
      ? XLSX.utils.json_to_sheet(rows)
      : XLSX.utils.aoa_to_sheet([['Sin registros']]);
  const csvBody = XLSX.utils.sheet_to_csv(ws);
  // UTF-8 BOM ensures Excel in Spanish preserves accents and ñ
  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const filename = `wild-wolves-${tableName}-${getTodayLocal()}.csv`;
  triggerDownload(blob, filename);
  return filename;
}
