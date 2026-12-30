'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Package,
  Plus,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  computeDashboardKPIs,
  computePendingDebts,
  formatCurrencyMXN,
  formatShortDateEs,
  getTodayLocal,
} from '@/lib/gestion/calculations';
import type { GestionDatabase, GestionTab, MetodoPago, Sede } from '@/lib/gestion/types';
import { SedeBadges } from './BrandAssets';
import { GlassCard, KpiCard, btnOrange, btnPrimary, btnSecondary } from './ui';

interface DashboardModuleProps {
  db: GestionDatabase;
  selectedSedeId: string;
  onNavigate: (tab: GestionTab) => void;
  onMarkDebtPaid: (asistenciaId: string, metodoPago: MetodoPago) => void;
}

export function DashboardModule({
  db,
  selectedSedeId,
  onNavigate,
  onMarkDebtPaid,
}: DashboardModuleProps) {
  const today = getTodayLocal();
  const kpis = useMemo(
    () => computeDashboardKPIs(db, selectedSedeId, today),
    [db, selectedSedeId, today]
  );
  const debts = useMemo(
    () => computePendingDebts(db, selectedSedeId),
    [db, selectedSedeId]
  );

  const visibleSedes: Sede[] = useMemo(() => {
    const active = db.sedes.filter((s) => s.activa);
    if (selectedSedeId === 'all') return active;
    return active.filter((s) => s.id === selectedSedeId);
  }, [db.sedes, selectedSedeId]);

  const showDebtCard = useMemo(() => {
    if (selectedSedeId === 'all') return true;
    const sede = db.sedes.find((s) => s.id === selectedSedeId);
    return Boolean(sede?.permite_cobro_clase);
  }, [db.sedes, selectedSedeId]);

  const selectedSedeLabel =
    selectedSedeId === 'all'
      ? 'Todas las sedes (CDMX / GAM + EDOMEX)'
      : db.sedes.find((s) => s.id === selectedSedeId)?.nombre || 'Sede';

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <GlassCard className="p-4 sm:p-5 border-[#00D8FF]/25">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#00D8FF]">
              Resumen del día · {formatShortDateEs(today)}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-black text-white tracking-tight">
              {selectedSedeLabel}
            </h1>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {visibleSedes.map((s) => (
                <div
                  key={s.id}
                  className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-[#0B0F19]/80 px-3 py-1.5"
                >
                  <span className="text-xs font-extrabold text-white">{s.nombre}</span>
                  <SedeBadges
                    estadoRegion={s.estado_region}
                    size="sm"
                    showModality
                    permiteCobro={s.permite_cobro_clase}
                    precioDefault={s.precio_clase_default}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onNavigate('asistencia')} className={btnPrimary}>
              <ClipboardCheck className="h-4 w-4" />
              Tomar lista
            </button>
            <button type="button" onClick={() => onNavigate('tienda')} className={btnOrange}>
              <ShoppingBag className="h-4 w-4" />
              Venta rápida
            </button>
            <button type="button" onClick={() => onNavigate('alumnos')} className={btnSecondary}>
              <UserPlus className="h-4 w-4" />
              Nuevo alumno
            </button>
          </div>
        </div>
      </GlassCard>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
        <KpiCard
          label="Alumnos activos"
          value={kpis.alumnosActivos}
          sublabel={
            selectedSedeId === 'all' ? 'Global en todas las sedes' : 'Inscritos en la sede actual'
          }
          accent="cyan"
          icon={<Users className="h-4 w-4" />}
        />

        <KpiCard
          label="Asistencias de hoy"
          value={kpis.asistenciasHoy}
          sublabel={`${kpis.faltasHoy} falta(s) registradas hoy`}
          accent="emerald"
          icon={<ClipboardCheck className="h-4 w-4" />}
        />

        <KpiCard
          label="Ingresos de hoy"
          value={formatCurrencyMXN(kpis.ingresosHoyTotal)}
          sublabel={`Clases: ${formatCurrencyMXN(kpis.ingresosHoyClases)} · Tienda: ${formatCurrencyMXN(kpis.ingresosHoyTienda)}${kpis.ingresosHoyOtros > 0 ? ` · Otros: ${formatCurrencyMXN(kpis.ingresosHoyOtros)}` : ''}`}
          accent="orange"
          icon={<TrendingUp className="h-4 w-4" />}
        />

        <KpiCard
          label="Egresos de hoy"
          value={formatCurrencyMXN(kpis.egresosHoy)}
          sublabel={`Balance del día: ${formatCurrencyMXN(kpis.ingresosHoyTotal - kpis.egresosHoy)}`}
          accent="magenta"
          icon={<TrendingDown className="h-4 w-4" />}
        />

        {showDebtCard ? (
          <KpiCard
            label="Adeudos pendientes"
            value={formatCurrencyMXN(kpis.adeudosMonto)}
            sublabel={
              kpis.adeudosCount > 0
                ? `${kpis.adeudosCount} clase(s) por cobrar (El Tenayo)`
                : 'Sin adeudos pendientes'
            }
            accent={kpis.adeudosCount > 0 ? 'amber' : 'emerald'}
            alert={kpis.adeudosCount > 0}
            icon={<DollarSign className="h-4 w-4" />}
          />
        ) : (
          <KpiCard
            label="Modalidad de cobro"
            value="Gratuita"
            sublabel="EDEN Juventino Rosas · Ingreso principal por Tienda"
            accent="emerald"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
        )}

        <KpiCard
          label="Alertas bajo stock"
          value={kpis.bajoStockProductos.length}
          sublabel={
            kpis.bajoStockProductos.length > 0
              ? 'Productos por resurtir en tienda'
              : 'Inventario en nivel óptimo'
          }
          accent={kpis.bajoStockProductos.length > 0 ? 'amber' : 'cyan'}
          alert={kpis.bajoStockProductos.length > 0}
          icon={<Package className="h-4 w-4" />}
        />
      </div>

      {/* Actionable Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending Debts (only for paid venues) */}
        {showDebtCard && (
          <GlassCard className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-base font-black text-white">Adeudos pendientes de clase</h2>
                <p className="text-xs text-slate-300">
                  Aplica únicamente a sedes con cobro por clase (El Tenayo · EDOMEX).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('asistencia')}
                className="inline-flex items-center gap-1 text-xs font-black text-[#00D8FF] hover:underline shrink-0"
              >
                Ir a lista <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {debts.length === 0 ? (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                Todo al corriente. No hay clases pendientes de pago.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {debts.slice(0, 12).map((d) => (
                  <div
                    key={d.asistencia.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-white">{d.alumnoNombre}</p>
                      <p className="text-xs text-amber-100">
                        {formatShortDateEs(d.asistencia.fecha)} · {formatCurrencyMXN(d.montoAdeudado)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMarkDebtPaid(d.asistencia.id, 'Efectivo')}
                        className="rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-black text-[#0B0F19] hover:bg-emerald-400 min-h-[34px]"
                      >
                        Pagó Efectivo
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkDebtPaid(d.asistencia.id, 'Transferencia')}
                        className="rounded-lg border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1.5 text-xs font-black text-cyan-100 hover:bg-cyan-500/30 min-h-[34px]"
                      >
                        Transf.
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        )}

        {/* Low Stock Products */}
        <GlassCard className={`p-4 sm:p-5 ${!showDebtCard ? 'lg:col-span-2' : ''}`}>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-black text-white">Alertas de bajo stock en tienda</h2>
              <p className="text-xs text-slate-300">
                Clave para monetización en EDEN Juventino Rosas y tienda general.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tienda')}
              className="inline-flex items-center gap-1 text-xs font-black text-[#FF6B00] hover:underline shrink-0"
            >
              Abrir tienda <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {kpis.bajoStockProductos.length === 0 ? (
            <div className="rounded-xl border border-white/15 bg-[#0B0F19]/70 p-4 text-sm text-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span>
                {db.productos_tienda.length === 0
                  ? 'Aún no has registrado productos en la tienda interna.'
                  : 'Todos los productos activos cuentan con inventario suficiente.'}
              </span>
              {db.productos_tienda.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate('tienda')}
                  className={btnOrange}
                >
                  <Plus className="h-4 w-4" />
                  Agregar producto
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {kpis.bajoStockProductos.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/45 bg-amber-500/10 px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-white">{p.nombre}</p>
                      <p className="text-xs text-amber-100">{p.categoria_producto}</p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#0B0F19] px-2.5 py-1 text-xs font-black text-amber-300 shrink-0">
                    Stock: {p.stock_actual} / mín. {p.stock_minimo}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
