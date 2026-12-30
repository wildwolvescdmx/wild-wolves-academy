'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  DollarSign,
  Users,
  X,
} from 'lucide-react';
import {
  formatCurrencyMXN,
  formatShortDateEs,
  generateId,
  getCategoriaMap,
  getTodayLocal,
} from '@/lib/gestion/calculations';
import { CLASS_PRICE_PRESETS } from '@/lib/gestion/constants';
import type {
  Alumno,
  Asistencia,
  GestionDatabase,
  MetodoPago,
} from '@/lib/gestion/types';
import { SedeBadges } from './BrandAssets';
import { EmptyState, GlassCard, btnPrimary, inputClass } from './ui';

interface AsistenciaModuleProps {
  db: GestionDatabase;
  selectedSedeId: string;
  onSaveAsistencia: (asistencia: Asistencia) => void;
  onSaveAsistenciaBatch: (asistencias: Asistencia[], successMessage?: string) => void;
  onNavigateToAlumnos: () => void;
}

export function AsistenciaModule({
  db,
  selectedSedeId,
  onSaveAsistencia,
  onSaveAsistenciaBatch,
  onNavigateToAlumnos,
}: AsistenciaModuleProps) {
  const [fecha, setFecha] = useState(getTodayLocal());
  const [localSedeId, setLocalSedeId] = useState(() =>
    selectedSedeId !== 'all' ? selectedSedeId : db.sedes.find((s) => s.activa)?.id || ''
  );
  const [categoriaId, setCategoriaId] = useState<string>('all');
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);

  // Sync with global selector when user switches to a specific sede
  useEffect(() => {
    if (selectedSedeId !== 'all') {
      setLocalSedeId(selectedSedeId);
    }
  }, [selectedSedeId]);

  const activeSede = useMemo(
    () => db.sedes.find((s) => s.id === localSedeId) || db.sedes[0],
    [db.sedes, localSedeId]
  );

  const [sessionPrice, setSessionPrice] = useState<number>(
    activeSede?.precio_clase_default || 40
  );

  useEffect(() => {
    if (activeSede) {
      setSessionPrice(activeSede.permite_cobro_clase ? activeSede.precio_clase_default || 40 : 0);
    }
  }, [activeSede?.id, activeSede?.precio_clase_default, activeSede?.permite_cobro_clase]);

  const catMap = useMemo(() => getCategoriaMap(db.categorias), [db.categorias]);

  const alumnosEnLista = useMemo(() => {
    if (!activeSede) return [];
    return db.alumnos
      .filter((a) => {
        if (!a.activo) return false;
        if (a.sede_id !== activeSede.id) return false;
        if (categoriaId !== 'all' && a.categoria_id !== categoriaId) return false;
        return true;
      })
      .sort((x, y) => x.nombre_completo.localeCompare(y.nombre_completo, 'es'));
  }, [db.alumnos, activeSede, categoriaId]);

  const attendanceByAlumno = useMemo(() => {
    const map = new Map<string, Asistencia>();
    for (const a of db.asistencias) {
      if (a.fecha === fecha) {
        map.set(a.alumno_id, a);
      }
    }
    return map;
  }, [db.asistencias, fecha]);

  const summary = useMemo(() => {
    let presentes = 0;
    let faltas = 0;
    let cobrado = 0;
    let pendiente = 0;
    for (const al of alumnosEnLista) {
      const rec = attendanceByAlumno.get(al.id);
      if (!rec) continue;
      if (rec.presente) {
        presentes += 1;
        if (activeSede?.permite_cobro_clase) {
          if (rec.pagado && rec.metodo_pago !== 'Pendiente') {
            cobrado += Number(rec.monto_cobrado) || 0;
          } else {
            pendiente += Number(rec.monto_cobrado) || sessionPrice;
          }
        }
      } else {
        faltas += 1;
      }
    }
    return {
      presentes,
      faltas,
      sinMarcar: Math.max(0, alumnosEnLista.length - presentes - faltas),
      cobrado,
      pendiente,
    };
  }, [alumnosEnLista, attendanceByAlumno, activeSede, sessionPrice]);

  const buildRecord = (
    alumno: Alumno,
    existing: Asistencia | undefined,
    overrides: Partial<Asistencia>
  ): Asistencia => {
    const isPaidVenue = Boolean(activeSede?.permite_cobro_clase);
    const base: Asistencia = existing || {
      id: generateId(),
      alumno_id: alumno.id,
      sede_id: alumno.sede_id,
      categoria_id: alumno.categoria_id,
      fecha,
      presente: false,
      pagado: false,
      monto_cobrado: 0,
      metodo_pago: isPaidVenue ? 'Pendiente' : 'Gratis',
      notas: '',
    };

    const next: Asistencia = {
      ...base,
      ...overrides,
      sede_id: alumno.sede_id,
      categoria_id: alumno.categoria_id,
      fecha,
    };

    // Enforce free venue rule (EDEN Juventino Rosas)
    if (!isPaidVenue) {
      next.pagado = false;
      next.monto_cobrado = 0;
      next.metodo_pago = 'Gratis';
    } else if (!next.presente) {
      next.pagado = false;
      next.monto_cobrado = 0;
      next.metodo_pago = 'Pendiente';
    }

    return next;
  };

  const handleMarkPresent = (alumno: Alumno) => {
    const existing = attendanceByAlumno.get(alumno.id);
    const isPaidVenue = Boolean(activeSede?.permite_cobro_clase);
    const next = buildRecord(alumno, existing, {
      presente: true,
      pagado: isPaidVenue ? (existing?.presente ? existing.pagado : true) : false,
      monto_cobrado: isPaidVenue
        ? existing?.presente && existing.monto_cobrado > 0
          ? existing.monto_cobrado
          : sessionPrice
        : 0,
      metodo_pago: isPaidVenue
        ? existing?.presente
          ? existing.metodo_pago
          : 'Efectivo'
        : 'Gratis',
    });
    onSaveAsistencia(next);
  };

  const handleMarkAbsent = (alumno: Alumno) => {
    const existing = attendanceByAlumno.get(alumno.id);
    onSaveAsistencia(buildRecord(alumno, existing, { presente: false }));
  };

  const handlePaymentMethod = (alumno: Alumno, metodo: MetodoPago) => {
    const existing = attendanceByAlumno.get(alumno.id);
    const isPaid = metodo === 'Efectivo' || metodo === 'Transferencia';
    const amount =
      existing?.monto_cobrado && existing.monto_cobrado > 0 ? existing.monto_cobrado : sessionPrice;
    onSaveAsistencia(
      buildRecord(alumno, existing, {
        presente: true,
        pagado: isPaid,
        monto_cobrado: amount,
        metodo_pago: metodo,
      })
    );
  };

  const handleAmountChange = (alumno: Alumno, newAmount: number) => {
    const existing = attendanceByAlumno.get(alumno.id);
    if (!existing) return;
    onSaveAsistencia(
      buildRecord(alumno, existing, {
        monto_cobrado: Math.max(0, newAmount),
      })
    );
  };

  const handleNotesChange = (alumno: Alumno, notas: string) => {
    const existing = attendanceByAlumno.get(alumno.id);
    onSaveAsistencia(buildRecord(alumno, existing, { notas }));
  };

  const handleMarkAllPresent = () => {
    const isPaidVenue = Boolean(activeSede?.permite_cobro_clase);
    const batch: Asistencia[] = [];
    for (const al of alumnosEnLista) {
      if (!attendanceByAlumno.has(al.id)) {
        batch.push(
          buildRecord(al, undefined, {
            presente: true,
            pagado: isPaidVenue,
            monto_cobrado: isPaidVenue ? sessionPrice : 0,
            metodo_pago: isPaidVenue ? 'Efectivo' : 'Gratis',
          })
        );
      }
    }
    if (batch.length > 0) {
      onSaveAsistenciaBatch(batch, `${batch.length} asistencia(s) marcadas como Presente.`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Card */}
      <GlassCard className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-black text-white flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-[#00D8FF]" />
              Toma de Asistencia Rápida
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">{formatShortDateEs(fecha)}</p>
          </div>
          {activeSede && (
            <SedeBadges
              estadoRegion={activeSede.estado_region}
              size="md"
              showModality
              permiteCobro={activeSede.permite_cobro_clase}
              precioDefault={activeSede.precio_clase_default}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-300 mb-1">
              Fecha
            </label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-300 mb-1">
              Sede
            </label>
            <select
              value={localSedeId}
              onChange={(e) => setLocalSedeId(e.target.value)}
              className={inputClass}
            >
              {db.sedes
                .filter((s) => s.activa)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} ({s.estado_region})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-300 mb-1">
              Categoría
            </label>
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
              className={inputClass}
            >
              <option value="all">Todas las categorías</option>
              {db.categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} ({c.rama})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Venue Modality Bar */}
        {activeSede?.permite_cobro_clase ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF6B00]/50 bg-[#FF6B00]/15 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-black text-orange-100">
              <DollarSign className="h-4 w-4 text-[#FF6B00]" />
              <span>Tarifa de clase hoy (El Tenayo):</span>
            </div>
            <div className="flex items-center gap-2">
              {CLASS_PRICE_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSessionPrice(p)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-black min-h-[36px] ${
                    sessionPrice === p
                      ? 'border-white bg-[#FF6B00] text-white'
                      : 'border-white/25 bg-[#0B0F19] text-slate-200'
                  }`}
                >
                  ${p}
                </button>
              ))}
              <input
                type="number"
                min={0}
                value={sessionPrice}
                onChange={(e) => setSessionPrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-20 rounded-lg border border-white/25 bg-[#0B0F19] px-2.5 py-1.5 text-xs font-black text-white min-h-[36px]"
                aria-label="Precio de clase personalizado"
              />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-100">
            EDEN Juventino Rosas — Modalidad <strong>Sin costo ($0 MXN)</strong>. Todas las
            asistencias se marcan automáticamente como Gratis y sin alertas de adeudo.
          </div>
        )}
      </GlassCard>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-center">
          <div className="text-2xl font-black text-emerald-300">{summary.presentes}</div>
          <div className="text-[11px] font-bold uppercase text-emerald-100">Presentes</div>
        </div>
        <div className="rounded-xl border border-[#E6007E]/40 bg-[#E6007E]/10 p-3 text-center">
          <div className="text-2xl font-black text-pink-300">{summary.faltas}</div>
          <div className="text-[11px] font-bold uppercase text-pink-100">Faltas</div>
        </div>
        {activeSede?.permite_cobro_clase ? (
          <>
            <div className="rounded-xl border border-[#00D8FF]/40 bg-[#00D8FF]/10 p-3 text-center">
              <div className="text-xl font-black text-[#00D8FF]">
                {formatCurrencyMXN(summary.cobrado)}
              </div>
              <div className="text-[11px] font-bold uppercase text-cyan-100">Cobrado</div>
            </div>
            <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-center">
              <div className="text-xl font-black text-amber-300">
                {formatCurrencyMXN(summary.pendiente)}
              </div>
              <div className="text-[11px] font-bold uppercase text-amber-100">Pendiente</div>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-xl border border-white/15 bg-[#111827] p-3 text-center">
              <div className="text-2xl font-black text-slate-200">{summary.sinMarcar}</div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Sin marcar</div>
            </div>
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3 text-center">
              <div className="text-xl font-black text-emerald-200">$0 MXN</div>
              <div className="text-[11px] font-bold uppercase text-emerald-100">Sin costo</div>
            </div>
          </>
        )}
      </div>

      {/* Quick Action */}
      {alumnosEnLista.length > 0 && summary.sinMarcar > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className={btnPrimary}
          >
            <CheckCheck className="h-4 w-4" />
            Marcar sin registro como Presente ({summary.sinMarcar})
          </button>
        </div>
      )}

      {/* Attendance List (Mobile-First Big Buttons) */}
      {alumnosEnLista.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No hay alumnos en esta sede / categoría"
          description="Registra alumnos en el módulo de Alumnos y Categorías para pasar lista desde cancha."
          action={
            <button type="button" onClick={onNavigateToAlumnos} className={btnPrimary}>
              Ir a Alumnos
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {alumnosEnLista.map((alumno) => {
            const rec = attendanceByAlumno.get(alumno.id);
            const cat = catMap.get(alumno.categoria_id);
            const isPresent = rec?.presente === true;
            const isAbsent = rec?.presente === false;
            const isNoteOpen = expandedNoteId === alumno.id;

            return (
              <GlassCard
                key={alumno.id}
                className={`p-3.5 sm:p-4 space-y-3 transition ${
                  isPresent
                    ? 'border-emerald-400/70 bg-emerald-950/20'
                    : isAbsent
                      ? 'border-[#E6007E]/60 bg-pink-950/20'
                      : 'border-white/15'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                      {alumno.nombre_completo}
                    </h3>
                    <p className="text-xs font-semibold text-slate-300 mt-0.5">
                      {cat?.nombre || 'Sin categoría'} · {cat?.rama || '-'}
                      {rec && !activeSede?.permite_cobro_clase && isPresent && (
                        <span className="ml-2 rounded-md bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-black text-emerald-200">
                          Sin costo ($0)
                        </span>
                      )}
                    </p>
                  </div>

                  {/* BIG Sunlight-Readable Buttons */}
                  <div className="grid grid-cols-2 gap-2 sm:w-64 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMarkPresent(alumno)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-3 text-sm font-black transition min-h-[52px] ${
                        isPresent
                          ? 'border-emerald-300 bg-emerald-500 text-[#0B0F19] shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                          : 'border-emerald-400/40 bg-[#0B0F19] text-emerald-200 hover:border-emerald-300'
                      }`}
                    >
                      <Check className="h-5 w-5" />
                      Presente
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarkAbsent(alumno)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-3 text-sm font-black transition min-h-[52px] ${
                        isAbsent
                          ? 'border-pink-300 bg-[#E6007E] text-white shadow-[0_0_16px_rgba(230,0,126,0.4)]'
                          : 'border-[#E6007E]/40 bg-[#0B0F19] text-pink-200 hover:border-pink-300'
                      }`}
                    >
                      <X className="h-5 w-5" />
                      Falta
                    </button>
                  </div>
                </div>

                {/* Paid Venue Inline Controls (El Tenayo EDOMEX ONLY) */}
                {activeSede?.permite_cobro_clase && isPresent && rec && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0B0F19]/85 p-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['Efectivo', 'Transferencia', 'Pendiente'] as MetodoPago[]).map((m) => {
                        const selected = rec.metodo_pago === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handlePaymentMethod(alumno, m)}
                            className={`rounded-lg border px-3 py-2 text-xs font-black min-h-[38px] transition ${
                              selected
                                ? m === 'Pendiente'
                                  ? 'border-amber-300 bg-amber-400 text-[#0B0F19]'
                                  : 'border-[#00D8FF] bg-[#00D8FF] text-[#0B0F19]'
                                : 'border-white/20 bg-white/5 text-slate-200 hover:bg-white/15'
                            }`}
                          >
                            {m === 'Pendiente' ? 'Quedó a deber' : m}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-300">$</span>
                      <input
                        type="number"
                        min={0}
                        value={rec.monto_cobrado}
                        onChange={(e) =>
                          handleAmountChange(alumno, Number(e.target.value) || 0)
                        }
                        className="w-20 rounded-lg border border-white/25 bg-[#111827] px-2.5 py-1.5 text-sm font-black text-white min-h-[38px]"
                        aria-label={`Monto cobrado a ${alumno.nombre_completo}`}
                      />
                      <span className="text-[11px] font-bold text-slate-400">MXN</span>
                    </div>
                  </div>
                )}

                {/* Collapsible Notes */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setExpandedNoteId(isNoteOpen ? null : alumno.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white"
                  >
                    {isNoteOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                    {rec?.notas ? `Nota: ${rec.notas}` : 'Agregar nota'}
                  </button>
                </div>

                {isNoteOpen && (
                  <input
                    type="text"
                    value={rec?.notas || ''}
                    onChange={(e) => handleNotesChange(alumno, e.target.value)}
                    placeholder="Ej. Llegó 10 min tarde, trajo balón…"
                    className={inputClass}
                  />
                )}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
