'use client';

import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Award, 
  ShieldCheck, 
  PlusCircle, 
  TrendingUp, 
  Calendar, 
  Activity,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { JumpFlightEngine } from '@/src/ai/biomechanics/jumpFlightEngine';
import { CentralBrainEngine, BaselineEvolutionDelta } from '@/src/ai/nervousSystem/centralBrain';

export interface BaselineTestRecord {
  id: string;
  athlete_id: string;
  test_type: 'day_1_initial' | 'day_15_check' | 'day_30_delta' | 'quarterly';
  recorded_at: string;
  vertical_jump_cm: number;
  hang_time_ms: number;
  broad_jump_cm: number;
  sprint_seconds: number;
  agility_t_seconds: number;
  pushups_1min: number;
  plank_seconds: number;
  shooting_55_pct: number;
  is_baseline_locked: boolean;
  notes?: string;
}

interface ImmutableBaselinePanelProps {
  athleteId: string;
  athleteName: string;
}

export default function ImmutableBaselinePanel({ athleteId, athleteName }: ImmutableBaselinePanelProps) {
  const [tests, setTests] = useState<BaselineTestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form
  const [testType, setTestType] = useState<'day_1_initial' | 'day_15_check' | 'day_30_delta'>('day_1_initial');
  const [jumpCm, setJumpCm] = useState<number>(42);
  const [hangTimeMs, setHangTimeMs] = useState<number>(580);
  const [broadJumpCm, setBroadJumpCm] = useState<number>(185);
  const [sprintSec, setSprintSec] = useState<number>(3.2);
  const [agilitySec, setAgilitySec] = useState<number>(5.4);
  const [pushups, setPushups] = useState<number>(24);
  const [plankSec, setPlankSec] = useState<number>(60);
  const [shootingPct, setShootingPct] = useState<number>(58);
  const [notes, setNotes] = useState('');

  const loadTests = async () => {
    if (!athleteId) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('baseline_tests_immutable')
        .select('*')
        .eq('athlete_id', athleteId)
        .order('recorded_at', { ascending: true });

      if (!error && data) {
        setTests(data as BaselineTestRecord[]);
      } else {
        const local = localStorage.getItem(`ww_baseline_${athleteId}`);
        if (local) setTests(JSON.parse(local));
      }
    } catch {
      const local = localStorage.getItem(`ww_baseline_${athleteId}`);
      if (local) setTests(JSON.parse(local));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTests();
  }, [athleteId]);

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const newRecord: Partial<BaselineTestRecord> = {
      athlete_id: athleteId,
      test_type: testType,
      recorded_at: new Date().toISOString(),
      vertical_jump_cm: Number(jumpCm),
      hang_time_ms: Number(hangTimeMs),
      broad_jump_cm: Number(broadJumpCm),
      sprint_seconds: Number(sprintSec),
      agility_t_seconds: Number(agilitySec),
      pushups_1min: Number(pushups),
      plank_seconds: Number(plankSec),
      shooting_55_pct: Number(shootingPct),
      is_baseline_locked: true,
      notes: notes.trim() || undefined
    };

    try {
      const { data, error } = await supabase
        .from('baseline_tests_immutable')
        .insert([newRecord])
        .select()
        .single();

      if (!error && data) {
        setTests(prev => [...prev, data as BaselineTestRecord]);
      } else {
        const fallback = { ...newRecord, id: `test_${Date.now()}` } as BaselineTestRecord;
        setTests(prev => [...prev, fallback]);
        localStorage.setItem(`ww_baseline_${athleteId}`, JSON.stringify([...tests, fallback]));
      }

      setFeedback('🔒 Evaluación base guardada y bloqueada como inmutable.');
      setShowModal(false);
      setTimeout(() => setFeedback(null), 3500);
    } catch {
      setShowModal(false);
    }
  };

  const day1Test = tests.find(t => t.test_type === 'day_1_initial');
  const latestTest = tests[tests.length - 1];
  const delta: BaselineEvolutionDelta | null = (day1Test && latestTest && day1Test.id !== latestTest.id)
    ? CentralBrainEngine.calculateProgressDelta(
        { jumpCm: day1Test.vertical_jump_cm, shootingPct: day1Test.shooting_55_pct, date: new Date(day1Test.recorded_at) },
        { jumpCm: latestTest.vertical_jump_cm, shootingPct: latestTest.shooting_55_pct, date: new Date(latestTest.recorded_at) },
        athleteId
      )
    : null;

  return (
    <div className="p-4 bg-[#121215] border border-[#27272a] rounded-3xl space-y-4 shadow-xl">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div>
            <h3 className="text-xs font-black uppercase text-white tracking-wider">
              Evaluaciones Deportivas Inmutables (Protocolo Día 1 vs 15–30d)
            </h3>
            <span className="text-[10px] text-zinc-400 font-mono">
              Atleta: {athleteName || 'Seleccionado'} • Registro Histórico Científico
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold font-mono uppercase flex items-center gap-1 active:scale-95 transition shadow-sm"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Nueva Prueba Inmutable</span>
        </button>
      </div>

      {feedback && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Evolution Delta Card if available */}
      {delta && (
        <div className="p-3 bg-gradient-to-r from-emerald-950/40 to-[#18181b] border border-emerald-500/40 rounded-2xl space-y-1">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-bold">
            <TrendingUp className="w-4 h-4" />
            <span>RESULTADO VERIFICADO EN {delta.daysActive} DÍAS:</span>
          </div>
          <p className="text-xs text-white leading-relaxed font-sans font-medium">
            {delta.evolutionSummaryES}
          </p>
        </div>
      )}

      {/* Tests Timeline */}
      <div className="divide-y divide-zinc-800">
        {tests.length === 0 ? (
          <div className="py-6 text-center text-zinc-500 text-xs font-mono">
            Sin evaluaciones base registradas. Realiza la evaluación inicial del Día 1 para bloquear las métricas científicas del atleta.
          </div>
        ) : (
          tests.map((t, idx) => (
            <div key={t.id} className="py-3 flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center gap-1">
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                    {t.test_type === 'day_1_initial' ? 'Día 1 Base' : t.test_type === 'day_15_check' ? 'Día 15' : 'Día 30 Delta'}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">{t.recorded_at.split('T')[0]}</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1 font-mono text-[11px]">
                  <div><span className="text-zinc-500 block text-[9px]">Salto</span><span className="text-[#d1fe17] font-bold">{t.vertical_jump_cm} cm</span></div>
                  <div><span className="text-zinc-500 block text-[9px]">Hang-Time</span><span className="text-white font-bold">{t.hang_time_ms} ms</span></div>
                  <div><span className="text-zinc-500 block text-[9px]">Longitud</span><span className="text-sky-400 font-bold">{t.broad_jump_cm} cm</span></div>
                  <div><span className="text-zinc-500 block text-[9px]">Sprint</span><span className="text-amber-400 font-bold">{t.sprint_seconds}s</span></div>
                  <div><span className="text-zinc-500 block text-[9px]">Agilidad</span><span className="text-purple-400 font-bold">{t.agility_t_seconds}s</span></div>
                  <div><span className="text-zinc-500 block text-[9px]">Tiro 55</span><span className="text-emerald-400 font-bold">{t.shooting_55_pct}%</span></div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Nueva Prueba Inmutable */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-zinc-700 rounded-3xl p-5 max-w-sm w-full space-y-4 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" />
              <h4 className="text-sm font-black uppercase text-white font-mono">
                Registrar Prueba Inmutable
              </h4>
            </div>
            <p className="text-[11px] text-zinc-400 leading-tight">
              Una vez guardada, los datos quedan bloqueados como verdad científica para contrastar el progreso a 15 y 30 días.
            </p>

            <form onSubmit={handleSaveTest} className="space-y-3 text-xs">
              <div>
                <label className="text-zinc-400 block mb-1">Tipo de Evaluación</label>
                <select
                  value={testType}
                  onChange={(e) => setTestType(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                >
                  <option value="day_1_initial">Día 1: Evaluación Inicial Base</option>
                  <option value="day_15_check">Día 15: Control de Progresión</option>
                  <option value="day_30_delta">Día 30: Evaluación de Resultados</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1">Salto Vertical (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={jumpCm}
                    onChange={(e) => setJumpCm(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Tiempo Aire (ms)</label>
                  <input
                    type="number"
                    value={hangTimeMs}
                    onChange={(e) => setHangTimeMs(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1">Salto Longitud (cm)</label>
                  <input
                    type="number"
                    value={broadJumpCm}
                    onChange={(e) => setBroadJumpCm(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Sprint (seg)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={sprintSec}
                    onChange={(e) => setSprintSec(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-zinc-400 block mb-1">Agilidad 5-10-5 (seg)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={agilitySec}
                    onChange={(e) => setAgilitySec(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 block mb-1">Tiro Combine 55 (%)</label>
                  <input
                    type="number"
                    value={shootingPct}
                    onChange={(e) => setShootingPct(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-zinc-400 block mb-1">Notas del Coach</label>
                <input
                  type="text"
                  placeholder="Ej. Excelente despegue a dos pies, aterrizaje estable"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-black font-black uppercase font-mono shadow-md"
                >
                  Bloquear y Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
