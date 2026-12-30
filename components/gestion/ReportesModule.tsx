'use client';

import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import {
  computeFullReport,
  formatCurrencyMXN,
  formatShortDateEs,
  getTodayLocal,
} from '@/lib/gestion/calculations';
import { PERIODOS_FINANZAS } from '@/lib/gestion/constants';
import { exportFullExcel } from '@/lib/gestion/export';
import type { GestionDatabase, PeriodoFinanzas } from '@/lib/gestion/types';
import { OfficialLogo, SedeBadges } from './BrandAssets';
import { GlassCard, KpiCard, btnOrange, btnPrimary } from './ui';

interface ReportesModuleProps {
  db: GestionDatabase;
  selectedSedeId: string;
  onNotify: (type: 'success' | 'warning' | 'error', message: string) => void;
}

export function ReportesModule({ db, selectedSedeId, onNotify }: ReportesModuleProps) {
  const [periodo, setPeriodo] = useState<PeriodoFinanzas>('mes');
  const [refDate, setRefDate] = useState(getTodayLocal());

  const report = useMemo(
    () => computeFullReport(db, periodo, refDate, selectedSedeId),
    [db, periodo, refDate, selectedSedeId]
  );

  const selectedSedeLabel =
    selectedSedeId === 'all'
      ? 'Todas las sedes (CDMX / GAM + EDOMEX)'
      : db.sedes.find((s) => s.id === selectedSedeId)?.nombre || 'Sede';

  const handlePrint = () => {
    window.print();
  };

  const handleExportExcel = () => {
    const filename = exportFullExcel(db, periodo, refDate, selectedSedeId);
    onNotify('success', `Excel generado: ${filename}`);
  };

  return (
    <div className="space-y-5">
      {/* Controls (Hidden on Print) */}
      <GlassCard className="no-print p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-[#00D8FF]" />
              Generador de Informe Completo
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Listo para ver en pantalla, imprimir / guardar como PDF o exportar a Excel (.xlsx).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="date"
              value={refDate}
              onChange={(e) => setRefDate(e.target.value)}
              className="rounded-xl border border-white/20 bg-[#0B0F19] px-3 py-2 text-xs font-bold text-white min-h-[42px]"
            />
            <button type="button" onClick={handlePrint} className={btnPrimary}>
              <Printer className="h-4 w-4" />
              Imprimir / PDF
            </button>
            <button type="button" onClick={handleExportExcel} className={btnOrange}>
              <FileSpreadsheet className="h-4 w-4" />
              Exportar Excel
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PERIODOS_FINANZAS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriodo(p.id)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-black min-h-[38px] ${
                periodo === p.id
                  ? 'border-[#00D8FF] bg-[#00D8FF] text-[#0B0F19]'
                  : 'border-white/15 bg-[#0B0F19] text-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Printable Official Header */}
      <div className="print-only border-b-2 border-slate-800 pb-3 mb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <OfficialLogo name="lobo" className="h-12 w-12" imgClassName="h-12 w-12 object-contain" />
            <div>
              <h1 className="text-xl font-black text-slate-900">
                WILD WOLVES — Informe Completo de Gestión
              </h1>
              <p className="text-xs font-semibold text-slate-700">
                {selectedSedeLabel} · Periodo: {report.finanzas.range.label} (
                {report.finanzas.range.rangeLabel})
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-slate-700">
            <p className="font-bold">Emitido: {formatShortDateEs(getTodayLocal())}</p>
            <div className="mt-1 flex justify-end gap-1">
              <SedeBadges estadoRegion="CDMX / GAM" size="sm" />
              <SedeBadges estadoRegion="EDOMEX" size="sm" />
            </div>
          </div>
        </div>
      </div>

      {/* Report Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Alumnos activos"
          value={report.totalActivos}
          sublabel={`${report.totalInactivos} en baja lógica`}
          accent="cyan"
        />
        <KpiCard
          label="Tasa de asistencia"
          value={`${report.asistenciaTasaPct}%`}
          sublabel={`${report.asistenciasPresentes} pres. / ${report.asistenciasFaltas} faltas`}
          accent="emerald"
        />
        <KpiCard
          label="Ingresos periodo"
          value={formatCurrencyMXN(report.finanzas.ingresosTotal)}
          sublabel={`Clases: ${formatCurrencyMXN(report.finanzas.clasesTenayo)} · Tienda: ${formatCurrencyMXN(report.finanzas.ventasTienda)}`}
          accent="orange"
        />
        <KpiCard
          label="Ganancia neta"
          value={formatCurrencyMXN(report.finanzas.gananciaNeta)}
          sublabel={`Egresos: ${formatCurrencyMXN(report.finanzas.egresosTotal)}`}
          accent={report.finanzas.gananciaNeta >= 0 ? 'emerald' : 'magenta'}
        />
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GlassCard className="p-4 print-break-inside-avoid">
          <h2 className="text-sm font-black uppercase tracking-wider text-white print-text-dark mb-3">
            Inscritos por Sede
          </h2>
          <div className="space-y-2">
            {report.porSede.map((s) => (
              <div
                key={s.nombre}
                className="flex items-center justify-between text-xs border-b border-white/10 pb-2 last:border-b-0"
              >
                <div>
                  <span className="font-bold text-white print-text-dark">{s.nombre}</span>
                  <span className="ml-2 text-slate-400 print-text-muted">{s.region}</span>
                </div>
                <span className="font-black text-[#00D8FF] print-text-dark">{s.cantidad}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="p-4 print-break-inside-avoid">
          <h2 className="text-sm font-black uppercase tracking-wider text-white print-text-dark mb-3">
            Distribución por Edad y Rama
          </h2>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <p className="font-black text-[#FF6B00] print-text-dark">Edades</p>
              {report.distribucionEdades.map((e) => (
                <div key={e.grupo} className="flex justify-between">
                  <span className="text-slate-300 print-text-muted">{e.grupo}</span>
                  <span className="font-black text-white print-text-dark">{e.cantidad}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <p className="font-black text-[#00D8FF] print-text-dark">Ramas</p>
              {report.porRama.map((r) => (
                <div key={r.rama} className="flex justify-between">
                  <span className="text-slate-300 print-text-muted">{r.rama}</span>
                  <span className="font-black text-white print-text-dark">{r.cantidad}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4 print-break-inside-avoid">
          <h2 className="text-sm font-black uppercase tracking-wider text-white print-text-dark mb-3">
            Inscritos por Categoría
          </h2>
          {report.porCategoria.length === 0 ? (
            <p className="text-xs text-slate-400 print-text-muted">Sin alumnos activos.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {report.porCategoria.map((c) => (
                <div
                  key={`${c.nombre}-${c.rama}`}
                  className="flex justify-between border-b border-white/10 pb-1.5 last:border-b-0"
                >
                  <span className="text-slate-200 print-text-dark">
                    {c.nombre} ({c.rama})
                  </span>
                  <span className="font-black text-white print-text-dark">{c.cantidad}</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-4 print-break-inside-avoid">
          <h2 className="text-sm font-black uppercase tracking-wider text-white print-text-dark mb-3">
            Resumen Financiero y Asistencias ({report.finanzas.range.label})
          </h2>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300 print-text-muted">Clases El Tenayo (cobrado)</span>
              <span className="font-black text-white print-text-dark">
                {formatCurrencyMXN(report.finanzas.clasesTenayo)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300 print-text-muted">Clases pendientes de cobro</span>
              <span className="font-black text-amber-300 print-text-dark">
                {formatCurrencyMXN(report.pendienteClasesPeriodo)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300 print-text-muted">Ventas Tienda Interna</span>
              <span className="font-black text-[#FF6B00] print-text-dark">
                {formatCurrencyMXN(report.finanzas.ventasTienda)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300 print-text-muted">Otros ingresos / Mensualidad</span>
              <span className="font-black text-white print-text-dark">
                {formatCurrencyMXN(report.finanzas.mensualidadesYOtros)}
              </span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-1.5">
              <span className="text-slate-300 print-text-muted">Egresos</span>
              <span className="font-black text-pink-300 print-text-dark">
                -{formatCurrencyMXN(report.finanzas.egresosTotal)}
              </span>
            </div>
            <div className="flex justify-between border-t border-white/15 pt-1.5 text-sm">
              <span className="font-black text-white print-text-dark">Ganancia Neta</span>
              <span className="font-black text-emerald-300 print-text-dark">
                {formatCurrencyMXN(report.finanzas.gananciaNeta)}
              </span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Complete Directory Table */}
      <GlassCard className="p-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-white print-text-dark mb-3">
          Directorio Completo de Alumnos ({report.directorio.length})
        </h2>
        {report.directorio.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400 print-text-muted">
            Sin registros en el directorio.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="print-table w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/20 text-[10px] font-black uppercase tracking-wider text-slate-300 print-text-dark">
                  <th className="py-2 pr-3">Nombre</th>
                  <th className="py-2 pr-3">Sede</th>
                  <th className="py-2 pr-3">Categoría</th>
                  <th className="py-2 pr-3">Edad</th>
                  <th className="py-2 pr-3">Tel. Alumno</th>
                  <th className="py-2 pr-3">Padre / Tutor</th>
                  <th className="py-2 pr-3">Tel. Tutor</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {report.directorio.map((row, idx) => (
                  <tr key={`${row.nombre}-${idx}`}>
                    <td className="py-2 pr-3 font-bold text-white print-text-dark whitespace-nowrap">
                      {row.nombre}
                    </td>
                    <td className="py-2 pr-3 text-slate-300 print-text-dark whitespace-nowrap">
                      {row.sede}
                    </td>
                    <td className="py-2 pr-3 text-slate-200 print-text-dark whitespace-nowrap">
                      {row.categoria} ({row.rama})
                    </td>
                    <td className="py-2 pr-3 text-slate-200 print-text-dark">{row.edad}</td>
                    <td className="py-2 pr-3 text-slate-200 print-text-dark whitespace-nowrap">
                      {row.telefonoAlumno}
                    </td>
                    <td className="py-2 pr-3 text-slate-200 print-text-dark whitespace-nowrap">
                      {row.nombreTutor}
                    </td>
                    <td className="py-2 pr-3 text-slate-200 print-text-dark whitespace-nowrap">
                      {row.telefonoTutor}
                    </td>
                    <td className="py-2 text-slate-200 print-text-dark">{row.estado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
