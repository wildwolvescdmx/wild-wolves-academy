'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  computeFinancialSummary,
  formatCurrencyMXN,
  formatShortDateEs,
  generateId,
  getSedeMap,
  getTodayLocal,
} from '@/lib/gestion/calculations';
import {
  METODOS_PAGO_TODOS,
  ORIGENES_EGRESO,
  ORIGENES_INGRESO,
  PERIODOS_FINANZAS,
} from '@/lib/gestion/constants';
import type {
  GestionDatabase,
  MetodoPago,
  MovimientoFinanza,
  OrigenMovimiento,
  PeriodoFinanzas,
  TipoMovimiento,
} from '@/lib/gestion/types';
import {
  FieldLabel,
  GlassCard,
  KpiCard,
  Modal,
  btnMagenta,
  btnPrimary,
  btnSecondary,
  inputClass,
} from './ui';

interface FinanzasModuleProps {
  db: GestionDatabase;
  selectedSedeId: string;
  onSaveMovimiento: (mov: MovimientoFinanza) => void;
  onDeleteMovimiento: (id: string) => void;
}

export function FinanzasModule({
  db,
  selectedSedeId,
  onSaveMovimiento,
  onDeleteMovimiento,
}: FinanzasModuleProps) {
  const [periodo, setPeriodo] = useState<PeriodoFinanzas>('mes');
  const [refDate, setRefDate] = useState(getTodayLocal());
  const [filterTipo, setFilterTipo] = useState<string>('all');
  const [filterOrigen, setFilterOrigen] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Manual movement modal
  const [modalOpen, setModalOpen] = useState(false);
  const [tipo, setTipo] = useState<TipoMovimiento>('Egreso');
  const [origen, setOrigen] = useState<OrigenMovimiento>('Gasto Operativo');
  const [fecha, setFecha] = useState(getTodayLocal());
  const [sedeId, setSedeId] = useState<string>(selectedSedeId !== 'all' ? selectedSedeId : '');
  const [alumnoId, setAlumnoId] = useState<string>('');
  const [concepto, setConcepto] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [montoTotal, setMontoTotal] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('Efectivo');

  const sedeMap = useMemo(() => getSedeMap(db.sedes), [db.sedes]);

  const summary = useMemo(
    () => computeFinancialSummary(db, periodo, refDate, selectedSedeId),
    [db, periodo, refDate, selectedSedeId]
  );

  const comparisonData = useMemo(
    () => [
      { rubro: 'Clases El Tenayo', monto: summary.clasesTenayo },
      { rubro: 'Ventas Tienda', monto: summary.ventasTienda },
      { rubro: 'Otros Ingresos', monto: summary.mensualidadesYOtros },
      { rubro: 'Gastos / Egresos', monto: summary.egresosTotal },
    ],
    [summary]
  );

  const filteredMovimientos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return summary.movimientos.filter((m) => {
      if (filterTipo !== 'all' && m.tipo !== filterTipo) return false;
      if (filterOrigen !== 'all' && m.origen !== filterOrigen) return false;
      if (q && !m.concepto.toLowerCase().includes(q) && !m.origen.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [summary.movimientos, filterTipo, filterOrigen, search]);

  const openModal = (initialTipo: TipoMovimiento) => {
    setTipo(initialTipo);
    setOrigen(initialTipo === 'Egreso' ? 'Gasto Operativo' : 'Mensualidad');
    setFecha(getTodayLocal());
    setSedeId(selectedSedeId !== 'all' ? selectedSedeId : '');
    setAlumnoId('');
    setConcepto('');
    setCantidad('1');
    setMontoTotal('');
    setMetodoPago('Efectivo');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const monto = Math.max(0, Number(montoTotal) || 0);
    if (!concepto.trim() || monto <= 0) return;

    onSaveMovimiento({
      id: generateId(),
      fecha,
      tipo,
      origen,
      sede_id: sedeId || null,
      alumno_id: tipo === 'Ingreso' && alumnoId ? alumnoId : null,
      producto_id: null,
      asistencia_id: null,
      cantidad: Math.max(1, Math.round(Number(cantidad) || 1)),
      concepto: concepto.trim(),
      monto_total: monto,
      metodo_pago: metodoPago,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header & Period Selector */}
      <GlassCard className="p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#00D8FF]" />
              Finanzas Completas
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              {summary.range.label}: <strong>{summary.range.rangeLabel}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={refDate}
              onChange={(e) => setRefDate(e.target.value)}
              className="rounded-xl border border-white/20 bg-[#0B0F19] px-3 py-2 text-xs font-bold text-white min-h-[42px]"
              aria-label="Fecha de referencia del periodo"
            />
            <button type="button" onClick={() => openModal('Egreso')} className={btnMagenta}>
              <Plus className="h-4 w-4" />
              Registrar gasto
            </button>
            <button type="button" onClick={() => openModal('Ingreso')} className={btnPrimary}>
              <Plus className="h-4 w-4" />
              Otro ingreso
            </button>
          </div>
        </div>

        {/* Exact 7 Periods */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Periodos financieros">
          {PERIODOS_FINANZAS.map((p) => {
            const active = periodo === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriodo(p.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-black min-h-[40px] transition ${
                  active
                    ? 'border-[#00D8FF] bg-[#00D8FF] text-[#0B0F19] shadow-[0_0_16px_rgba(0,216,255,0.3)]'
                    : 'border-white/15 bg-[#0B0F19] text-slate-200 hover:border-white/35'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Ingresos totales"
          value={formatCurrencyMXN(summary.ingresosTotal)}
          sublabel={`Clases + Tienda + Otros`}
          accent="cyan"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <KpiCard
          label="Egresos totales"
          value={formatCurrencyMXN(summary.egresosTotal)}
          sublabel="Gastos operativos / compras"
          accent="magenta"
          icon={<TrendingDown className="h-4 w-4" />}
        />
        <KpiCard
          label="Ganancia neta"
          value={formatCurrencyMXN(summary.gananciaNeta)}
          sublabel={summary.gananciaNeta >= 0 ? 'Balance positivo' : 'Déficit en periodo'}
          accent={summary.gananciaNeta >= 0 ? 'emerald' : 'amber'}
          alert={summary.gananciaNeta < 0}
          icon={<Wallet className="h-4 w-4" />}
        />
        <KpiCard
          label="Clases vs Tienda"
          value={`${formatCurrencyMXN(summary.clasesTenayo)} / ${formatCurrencyMXN(summary.ventasTienda)}`}
          sublabel="El Tenayo vs Tienda Interna"
          accent="orange"
          icon={<BarChart3 className="h-4 w-4" />}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <GlassCard className="p-4 lg:col-span-2">
          <h2 className="text-sm font-black uppercase tracking-wider text-white mb-3">
            Evolución: Clases El Tenayo vs Tienda vs Egresos
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="periodo" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <YAxis tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0F19',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                  formatter={(val: unknown) => formatCurrencyMXN(Number(val) || 0)}
                />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#e2e8f0' }} />
                <Bar dataKey="clases" name="Clases El Tenayo" fill="#00D8FF" radius={[6, 6, 0, 0]} />
                <Bar dataKey="tienda" name="Ventas Tienda" fill="#FF6B00" radius={[6, 6, 0, 0]} />
                <Bar dataKey="egresos" name="Egresos" fill="#E6007E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <h2 className="text-sm font-black uppercase tracking-wider text-white mb-3">
            Comparativo del Periodo
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis type="number" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="rubro"
                  width={108}
                  tick={{ fill: '#f8fafc', fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B0F19',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                  formatter={(val: unknown) => formatCurrencyMXN(Number(val) || 0)}
                />
                <Bar dataKey="monto" name="Monto MXN" fill="#00D8FF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      {/* Movements Ledger */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-sm font-black uppercase tracking-wider text-white">
            Historial de movimientos ({filteredMovimientos.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar concepto…"
                className="rounded-xl border border-white/20 bg-[#0B0F19] pl-8 pr-3 py-2 text-xs font-medium text-white min-h-[38px]"
              />
            </div>
            <select
              value={filterTipo}
              onChange={(e) => setFilterTipo(e.target.value)}
              className="rounded-xl border border-white/20 bg-[#0B0F19] px-3 py-2 text-xs font-bold text-white min-h-[38px]"
            >
              <option value="all">Ingreso y Egreso</option>
              <option value="Ingreso">Solo Ingresos</option>
              <option value="Egreso">Solo Egresos</option>
            </select>
            <select
              value={filterOrigen}
              onChange={(e) => setFilterOrigen(e.target.value)}
              className="rounded-xl border border-white/20 bg-[#0B0F19] px-3 py-2 text-xs font-bold text-white min-h-[38px]"
            >
              <option value="all">Todos orígenes</option>
              <option value="Clase El Tenayo">Clase El Tenayo</option>
              <option value="Tienda">Tienda</option>
              <option value="Mensualidad">Mensualidad</option>
              <option value="Gasto Operativo">Gasto Operativo</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
        </div>

        {filteredMovimientos.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No hay movimientos registrados en este periodo con los filtros actuales.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/15 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Fecha</th>
                  <th className="py-2.5 pr-3">Tipo</th>
                  <th className="py-2.5 pr-3">Origen</th>
                  <th className="py-2.5 pr-3">Concepto</th>
                  <th className="py-2.5 pr-3">Sede</th>
                  <th className="py-2.5 pr-3">Pago</th>
                  <th className="py-2.5 pr-3 text-right">Monto</th>
                  <th className="py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredMovimientos.map((m) => (
                  <tr key={m.id} className="hover:bg-white/5">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-slate-300">
                      {formatShortDateEs(m.fecha)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
                          m.tipo === 'Ingreso'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'bg-[#E6007E]/25 text-pink-200'
                        }`}
                      >
                        {m.tipo}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-200 whitespace-nowrap">{m.origen}</td>
                    <td className="py-2.5 pr-3 font-semibold text-white">{m.concepto}</td>
                    <td className="py-2.5 pr-3 text-slate-300 whitespace-nowrap">
                      {m.sede_id ? sedeMap.get(m.sede_id)?.nombre || '-' : 'General'}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-300">{m.metodo_pago}</td>
                    <td
                      className={`py-2.5 pr-3 text-right font-black whitespace-nowrap ${
                        m.tipo === 'Ingreso' ? 'text-emerald-300' : 'text-pink-300'
                      }`}
                    >
                      {m.tipo === 'Ingreso' ? '+' : '-'}
                      {formatCurrencyMXN(m.monto_total)}
                    </td>
                    <td className="py-2.5 text-right">
                      {!m.asistencia_id && (
                        <button
                          type="button"
                          onClick={() => onDeleteMovimiento(m.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:border-[#E6007E] hover:text-pink-200"
                          aria-label={`Eliminar movimiento ${m.concepto}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* Manual Movement Modal */}
      <Modal
        open={modalOpen}
        title={tipo === 'Egreso' ? 'Registrar gasto / egreso' : 'Registrar ingreso manual'}
        subtitle="Compra de mercancía, gasolina, equipo de entrenamiento, mensualidades, etc."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Tipo</FieldLabel>
              <select
                value={tipo}
                onChange={(e) => {
                  const nextTipo = e.target.value as TipoMovimiento;
                  setTipo(nextTipo);
                  setOrigen(nextTipo === 'Egreso' ? 'Gasto Operativo' : 'Mensualidad');
                }}
                className={inputClass}
              >
                <option value="Egreso">Egreso</option>
                <option value="Ingreso">Ingreso</option>
              </select>
            </div>
            <div>
              <FieldLabel required>Origen</FieldLabel>
              <select
                value={origen}
                onChange={(e) => setOrigen(e.target.value as OrigenMovimiento)}
                className={inputClass}
              >
                {(tipo === 'Egreso' ? ORIGENES_EGRESO : ORIGENES_INGRESO).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel required>Concepto</FieldLabel>
            <input
              type="text"
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              className={inputClass}
              placeholder={
                tipo === 'Egreso'
                  ? 'Ej. Gasolina traslado a cancha / Compra 10 balones'
                  : 'Ej. Mensualidad equipo libre'
              }
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Monto total (MXN)</FieldLabel>
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={montoTotal}
                onChange={(e) => setMontoTotal(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <FieldLabel>Cantidad</FieldLabel>
              <input
                type="number"
                min={1}
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <FieldLabel required>Fecha</FieldLabel>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Sede</FieldLabel>
              <select
                value={sedeId}
                onChange={(e) => setSedeId(e.target.value)}
                className={inputClass}
              >
                <option value="">General</option>
                {db.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Método pago</FieldLabel>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}
                className={inputClass}
              >
                {METODOS_PAGO_TODOS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {tipo === 'Ingreso' && (
            <div>
              <FieldLabel>Asociar alumno (opcional · ideal para Mensualidad)</FieldLabel>
              <select
                value={alumnoId}
                onChange={(e) => setAlumnoId(e.target.value)}
                className={inputClass}
              >
                <option value="">Ingreso general (sin alumno específico)</option>
                {db.alumnos
                  .filter((a) => a.activo && (!sedeId || a.sede_id === sedeId))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nombre_completo}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              Cancelar
            </button>
            <button type="submit" className={tipo === 'Egreso' ? btnMagenta : btnPrimary}>
              Guardar {tipo.toLowerCase()}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
