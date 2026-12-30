'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Dumbbell, 
  HeartPulse, 
  Timer, 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Sparkles, 
  Layers, 
  Flame, 
  Target, 
  Award, 
  Volume2, 
  ChevronRight, 
  Info, 
  Zap,
  Check,
  Activity,
  Sliders,
  UserCheck
} from 'lucide-react';
import { 
  PhysicalTierLevel, 
  DailyReadinessCheckin, 
  ReadinessEvaluationResult, 
  WorkoutBlock, 
  WorkoutExercise, 
  PhysicalTierDefinition, 
  AthleteDNA, 
  AthleteDNAGender, 
  AthleteDNAAgeGroup,
  PlayerProfile
} from '@/types/wildwolves';
import { 
  PHYSICAL_TIERS, 
  FEMENIL_ACL_PREVENTION_WARMUP, 
  evaluateDailyReadiness, 
  applyPhysicalGuardrails, 
  generateAdaptedWorkout 
} from '@/ai/physicalEngine';
import PhysicsShotMap from './combine/PhysicsShotMap';
import InitialCombineModule from './combine/InitialCombineModule';

interface FisicoProgressionModuleProps {
  activePlayer?: PlayerProfile;
  onUpdateReadiness?: (checkin: DailyReadinessCheckin, evalResult: ReadinessEvaluationResult) => void;
}

export default function FisicoProgressionModule({
  activePlayer,
  onUpdateReadiness
}: FisicoProgressionModuleProps) {
  // ─── Sub-tabs Navigation ───────────────────────────────────────
  const [activeSubTab, setActiveSubTab] = useState<'progresion' | 'tiro_fisica' | 'combine'>('progresion');

  // ─── Athlete Biotype State (From Profile or Default) ───────────
  const [gender, setGender] = useState<AthleteDNAGender>(
    (activePlayer?.dna?.gender as AthleteDNAGender) || 'varonil'
  );
  const [ageGroup, setAgeGroup] = useState<AthleteDNAAgeGroup>(
    (activePlayer?.dna?.ageGroup as AthleteDNAAgeGroup) || '13-15'
  );
  const [selectedTier, setSelectedTier] = useState<PhysicalTierLevel>('iniciacion');

  const athleteDna: AthleteDNA = useMemo(() => {
    return {
      gender,
      age: ageGroup === '10-12' ? 11 : ageGroup === '13-15' ? 14 : ageGroup === '16-18' ? 17 : 20,
      ageGroup,
      ballSize: gender === 'femenil' || ageGroup === '10-12' ? 6 : 7,
      position: activePlayer?.position || 'Escolta',
      trainingEnvironment: 'calistenia',
      fitnessLevel: selectedTier,
      dailyHours: (activePlayer?.dna?.dailyHours || 2) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
      favoriteIdolId: activePlayer?.dna?.favoriteIdolId || 'curry',
      subscriptionTier: (activePlayer?.subscriptionTier === 'elite' ? 'pro' : activePlayer?.subscriptionTier) || 'free',
      freeAiTrialsRemaining: activePlayer?.dna?.freeAiTrialsRemaining ?? 3,
      standingReachCm: activePlayer?.dna?.standingReachCm || 215,
      heightCm: activePlayer?.heightCm || 172
    };
  }, [gender, ageGroup, selectedTier, activePlayer]);

  // ─── 1. Daily 10-Second Readiness Check-in State ──────────────
  const [sleepHours, setSleepHours] = useState<number>(7.5);
  const [energyLevel, setEnergyLevel] = useState<number>(4);
  const [jointDiscomforts, setJointDiscomforts] = useState<string[]>([]);
  const [weekendGames, setWeekendGames] = useState<number>(1);
  const [checkinSaved, setCheckinSaved] = useState<boolean>(false);

  const toggleJointDiscomfort = (area: string) => {
    setJointDiscomforts((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const dailyCheckin: DailyReadinessCheckin = useMemo(() => {
    return {
      athleteId: activePlayer?.id || 'ww-athlete-01',
      date: new Date().toISOString().split('T')[0],
      sleepQuality: sleepHours >= 7 ? 5 : sleepHours >= 5 ? 3 : 2,
      sleepHours,
      energyLevel,
      jointDiscomforts: jointDiscomforts.length > 0 ? jointDiscomforts : false,
      weekendGamesCount: weekendGames
    };
  }, [activePlayer, sleepHours, energyLevel, jointDiscomforts, weekendGames]);

  const readinessEvaluation: ReadinessEvaluationResult = useMemo(() => {
    return evaluateDailyReadiness(dailyCheckin, athleteDna);
  }, [dailyCheckin, athleteDna]);

  // ─── 2. 9-Tier Routine Modulation & Guardrails ────────────────
  const adaptedRoutine = useMemo(() => {
    return generateAdaptedWorkout(selectedTier, dailyCheckin, athleteDna);
  }, [selectedTier, dailyCheckin, athleteDna]);

  const guardrailInfo = useMemo(() => {
    return applyPhysicalGuardrails(selectedTier, athleteDna);
  }, [selectedTier, athleteDna]);

  // ─── 3. Web Audio HIIT Timer & Tone Synthesizer ───────────────
  const [timerSeconds, setTimerSeconds] = useState<number>(30);
  const [initialIntervalSec, setInitialIntervalSec] = useState<number>(30);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [timerMode, setTimerMode] = useState<'trabajo' | 'descanso'>('trabajo');
  const [completedSets, setCompletedSets] = useState<Record<string, boolean>>({});

  const audioContextRef = useRef<AudioContext | null>(null);

  const playBeep = (freq: number = 880, duration: number = 0.1) => {
    try {
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume();
      }
      const osc = audioContextRef.current.createOscillator();
      const gain = audioContextRef.current.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioContextRef.current.currentTime);
      gain.gain.setValueAtTime(0.15, audioContextRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioContextRef.current.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioContextRef.current.destination);
      osc.start();
      osc.stop(audioContextRef.current.currentTime + duration);
    } catch {
      // Audio playback fails gracefully if blocked by browser policy
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerRunning && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          const next = prev - 1;
          // Countdown beeps at 3, 2, 1 seconds
          if (next === 3 || next === 2 || next === 1) {
            playBeep(880, 0.12);
          } else if (next === 0) {
            // High burst beep on finish
            playBeep(1760, 0.4);
          }
          return next;
        });
      }, 1000);
    } else if (timerSeconds === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      // Auto-switch between work and rest
      if (timerMode === 'trabajo') {
        setTimerMode('descanso');
        setTimerSeconds(15);
      } else {
        setTimerMode('trabajo');
        setTimerSeconds(initialIntervalSec);
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timerSeconds, timerMode, initialIntervalSec]);

  const toggleSetCompleted = (exerciseIndex: number, setNum: number) => {
    const key = `ex-${exerciseIndex}-set-${setNum}`;
    setCompletedSets((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const TIERS_LIST: PhysicalTierLevel[] = [
    'nivel_0',
    'iniciacion',
    'basico',
    'intermedio',
    'avanzado',
    'experto',
    'militar',
    'elite_pro',
    'ultra_instinto'
  ];

  return (
    <div className="w-full space-y-4 pb-12">
      {/* ─── PESTAÑAS SUPERIORES DEL MÓDULO FÍSICO ─────────────────── */}
      <div className="p-1.5 rounded-2xl bg-[#121215] border border-[#27272a] grid grid-cols-3 gap-1 shadow-lg">
        <button
          onClick={() => setActiveSubTab('progresion')}
          className={`py-2 px-2 rounded-xl text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'progresion'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Dumbbell className="w-3.5 h-3.5" />
          <span>9 Niveles & Check-in</span>
        </button>

        <button
          onClick={() => setActiveSubTab('tiro_fisica')}
          className={`py-2 px-2 rounded-xl text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'tiro_fisica'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span>Física de Tiro FIBA</span>
        </button>

        <button
          onClick={() => setActiveSubTab('combine')}
          className={`py-2 px-2 rounded-xl text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 transition-all ${
            activeSubTab === 'combine'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Combine 55 & Salto</span>
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* SUB-TAB 1: PROGRESIÓN FÍSICA, CHECK-IN & REPRODUCTOR HIIT      */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'progresion' && (
        <div className="space-y-4">
          {/* ─── 1. DAILY 10-SECOND READINESS CHECK-IN CARD ─────────── */}
          <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-cyan-400/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-mono font-black uppercase text-white flex items-center gap-1.5">
                    Check-in Diario de 10 Segundos <span className="text-cyan-400 font-bold text-[10px]">Readiness</span>
                  </h3>
                  <p className="text-[9px] text-zinc-400 font-mono">
                    Evalúa sueño, fatiga neuromuscular y modula la carga de hoy
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono font-black text-white">
                  Score: <strong className={readinessEvaluation.readinessScore < 60 ? 'text-red-400' : readinessEvaluation.readinessScore < 75 ? 'text-amber-400' : 'text-[#d1fe17]'}>
                    {readinessEvaluation.readinessScore}/100
                  </strong>
                </span>
              </div>
            </div>

            {/* FORMULARIO DE CHECK-IN RÁPIDO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#27272a]">
              {/* Horas de Sueño */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-zinc-400">Horas de Sueño Anoche:</span>
                  <span className={`font-bold ${sleepHours < 5 ? 'text-red-400' : 'text-white'}`}>
                    {sleepHours} hrs {sleepHours < 5 && '⚠️ <5h'}
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={10}
                  step={0.5}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(Number(e.target.value))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Nivel de Energía (1-5) */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-zinc-400">Energía Neuromuscular (1-5):</span>
                  <span className={`font-bold ${energyLevel <= 2 ? 'text-red-400' : 'text-white'}`}>
                    {energyLevel} / 5 {energyLevel <= 2 && '🚨 Fatiga'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setEnergyLevel(lvl)}
                      className={`text-[10px] font-mono py-1 rounded-lg border font-bold transition-all ${
                        energyLevel === lvl
                          ? lvl <= 2
                            ? 'bg-red-500/20 border-red-500 text-red-300'
                            : 'bg-cyan-400/20 border-cyan-400 text-cyan-300'
                          : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Partidos Jugados el Fin de Semana */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-zinc-400">Partidos Fin de Semana:</span>
                  <span className={`font-bold ${weekendGames >= 4 ? 'text-amber-400' : 'text-white'}`}>
                    {weekendGames} partidos {weekendGames >= 4 && '⚠️ Sobrecarga'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={1}
                  value={weekendGames}
                  onChange={(e) => setWeekendGames(Number(e.target.value))}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
              </div>

              {/* Molestias Articulares */}
              <div className="space-y-1">
                <span className="text-[11px] font-mono text-zinc-400 block">
                  Molestias Articulares Hoy:
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'rodilla', label: 'Rodilla' },
                    { id: 'tobillo', label: 'Tobillo' },
                    { id: 'espalda', label: 'Espalda' },
                    { id: 'hombro', label: 'Hombro' }
                  ].map((area) => (
                    <button
                      key={area.id}
                      onClick={() => toggleJointDiscomfort(area.id)}
                      className={`text-[9px] font-mono py-1 rounded-lg border transition-all ${
                        jointDiscomforts.includes(area.id)
                          ? 'bg-red-500/30 border-red-500 text-red-200 font-bold'
                          : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {area.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* BANNER AUTOMÁTICO DE EXPLICACIÓN (CRIMSON O AMBER) */}
            {readinessEvaluation.isVolumeReduced || readinessEvaluation.isPlyometricsBanned ? (
              <div
                className={`mt-3 p-3 rounded-xl border animate-in fade-in ${
                  readinessEvaluation.isPlyometricsBanned
                    ? 'bg-red-950/40 border-red-500/50 text-red-200'
                    : 'bg-amber-950/40 border-amber-500/50 text-amber-200'
                }`}
              >
                <div className="flex items-center gap-2 font-mono font-bold text-xs uppercase mb-1">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>
                    {readinessEvaluation.isPlyometricsBanned
                      ? '🚨 Protocolo de Protección Articular Activado'
                      : '⚠️ Modulación de Carga por Fatiga Acumulada'}
                  </span>
                </div>
                <div className="space-y-1 text-[11px] font-mono">
                  {readinessEvaluation.fatigueTriggers.map((trig, idx) => (
                    <p key={idx} className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{trig}</span>
                    </p>
                  ))}
                </div>
                <div className="mt-2 pt-2 border-t border-white/10 text-[10px] font-mono">
                  <strong>Ajuste Automático del Coach:</strong> Volumen al{' '}
                  {Math.round(readinessEvaluation.reductionFactor * 100)}% de series
                  {readinessEvaluation.isPlyometricsBanned && ' • Saltos pliométricos sustituidos por isometrías en pared'}.
                </div>
              </div>
            ) : (
              <div className="mt-3 p-2 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  Estado óptimo para sesión de alta intensidad y transferencia en duela de Carmen Serdán.
                </span>
              </div>
            )}
          </div>

          {/* ─── SELECTORES DE BIOTIPO PARA GUARDRAILS LIVE ──────────── */}
          <div className="p-3 rounded-2xl bg-[#121215] border border-[#27272a] shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono text-zinc-400 uppercase">
                Ajuste de Biotipo (Guardrails Médicos Academy)
              </span>
              <span className="text-[9px] font-mono text-zinc-400">
                Carmen Serdán • Director Técnico: Coach Ricardo
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid grid-cols-2 gap-1 bg-[#18181b] p-0.5 rounded-xl border border-zinc-800">
                <button
                  onClick={() => setGender('varonil')}
                  className={`text-[10px] font-mono py-1 rounded-lg font-bold transition-all ${
                    gender === 'varonil' ? 'bg-[#d1fe17] text-black shadow-sm' : 'text-zinc-400'
                  }`}
                >
                  Varonil
                </button>
                <button
                  onClick={() => setGender('femenil')}
                  className={`text-[10px] font-mono py-1 rounded-lg font-bold transition-all ${
                    gender === 'femenil' ? 'bg-[#d1fe17] text-black shadow-sm' : 'text-zinc-400'
                  }`}
                >
                  Femenil (LCA)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-[#18181b] p-0.5 rounded-xl border border-zinc-800">
                {(['10-12', '13-15', '16-18'] as AthleteDNAAgeGroup[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setAgeGroup(cat)}
                    className={`text-[10px] font-mono py-1 rounded-lg font-bold transition-all ${
                      ageGroup === cat ? 'bg-amber-400 text-black shadow-sm' : 'text-zinc-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* BANNERS DE GUARDRAILS ESPECÍFICOS */}
            {gender === 'femenil' && (
              <div className="mt-2.5 p-2 rounded-xl bg-purple-950/30 border border-purple-500/40 text-purple-200 text-[10px] font-mono flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-purple-300">Guardrail Femenil: Prevención de Lesión LCA</strong>
                  <p className="text-[9px] text-zinc-300 mt-0.5">
                    Activación obligatoria de glúteo medio, control del colapso en valgo de rodilla y aterrizajes silenciosos en punta-planta-talón.
                  </p>
                </div>
              </div>
            )}

            {ageGroup === '10-12' && (
              <div className="mt-2.5 p-2 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-[10px] font-mono flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-amber-300">Guardrail Infantil (10-12 Años): Tope Peso Corporal</strong>
                  <p className="text-[9px] text-zinc-300 mt-0.5">
                    Protección estricta de cartílagos de crecimiento: se restringe a calistenia, saltos con cuerda y bandas ligeras de 2 kg. Nivel tope: Básico.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ─── 2. SELECTOR DE LOS 9 NIVELES FÍSICOS ────────────────── */}
          <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#d1fe17]" />
                <h3 className="text-xs font-mono font-black uppercase text-white">
                  Progresión Física Oficial (9 Niveles Wild Wolves)
                </h3>
              </div>
              <span className="text-[9px] font-mono text-zinc-400">
                {PHYSICAL_TIERS[selectedTier]?.durationWeeks} Semanas de Duración
              </span>
            </div>

            {/* CARRUSEL / SELECTOR DE 9 NIVELES */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {TIERS_LIST.map((tierKey, index) => {
                const def = PHYSICAL_TIERS[tierKey];
                const isSelected = selectedTier === tierKey;
                const isBlockedByGuardrail = ageGroup === '10-12' && index > 2;

                return (
                  <button
                    key={tierKey}
                    disabled={isBlockedByGuardrail}
                    onClick={() => setSelectedTier(tierKey)}
                    className={`min-w-[130px] p-2.5 rounded-xl border text-left transition-all shrink-0 ${
                      isSelected
                        ? 'bg-[#d1fe17] border-[#d1fe17] text-black shadow-lg shadow-[#d1fe17]/20 font-bold'
                        : isBlockedByGuardrail
                        ? 'bg-[#0e0e11] border-zinc-900 text-zinc-400 opacity-50 cursor-not-allowed'
                        : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[9px] font-mono uppercase ${isSelected ? 'text-black' : 'text-zinc-400'}`}>
                        Nivel {index}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-black" />}
                    </div>
                    <div className="text-xs font-mono font-black mt-1 line-clamp-1">
                      {def.name.split(':')[1]?.trim() || def.name}
                    </div>
                    <span className={`text-[8px] font-mono block mt-1 ${isSelected ? 'text-zinc-800' : 'text-zinc-400'}`}>
                      {def.durationWeeks} sem • {def.aerobicEngine.jumpRopeTargetReps} saltos
                    </span>
                  </button>
                );
              })}
            </div>

            {/* DETALLES DEL NIVEL SELECCIONADO */}
            <div className="mt-3 p-3 rounded-xl bg-[#18181b] border border-zinc-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-mono font-black text-white">
                  {PHYSICAL_TIERS[selectedTier]?.name}
                </span>
                <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-[#d1fe17]/20 text-[#d1fe17] font-bold">
                  {PHYSICAL_TIERS[selectedTier]?.aerobicEngine.jumpRopeTargetReps} saltos cuerda | {PHYSICAL_TIERS[selectedTier]?.aerobicEngine.shuttleRunTargetSec}s shuttle
                </span>
              </div>
              <div className="space-y-1 mt-2">
                <span className="text-[10px] font-mono text-zinc-400 block font-bold">
                  Hitos de Graduación para Subir de Nivel:
                </span>
                {PHYSICAL_TIERS[selectedTier]?.progressionMilestones.map((ms, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 text-[10px] text-zinc-300">
                    <CheckCircle2 className="w-3 h-3 text-[#d1fe17] shrink-0 mt-0.5" />
                    <span>{ms}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ─── 3. REPRODUCTOR DE RUTINA & CHECKLIST CON TIMER HIIT ─── */}
          <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#d1fe17]" />
                <h3 className="text-xs font-mono font-black uppercase text-white">
                  Rutina Adaptada & Timer HIIT Web Audio
                </h3>
              </div>
              <span className="text-[10px] font-mono text-zinc-400">
                Carmen Serdán • Pesas 2kg / Calistenia
              </span>
            </div>

            {/* WIDGET DEL TIMER HIIT CON BEEPS */}
            <div className="p-3 rounded-xl bg-[#09090b] border border-zinc-800 flex items-center justify-between mb-3">
              <div>
                <span className={`text-[10px] font-mono uppercase font-bold block ${timerMode === 'trabajo' ? 'text-[#d1fe17]' : 'text-cyan-400'}`}>
                  {timerMode === 'trabajo' ? '🔥 Tiempo de Trabajo / Serie' : '💤 Descanso Recuperador'}
                </span>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-3xl font-black font-mono text-white tabular-nums">
                    {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:{String(timerSeconds % 60).padStart(2, '0')}
                  </span>
                  <span className="text-[9px] font-mono text-zinc-400">seg</span>
                </div>
              </div>

              {/* Controles del Timer */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold transition-all ${
                    isTimerRunning
                      ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20'
                      : 'bg-[#d1fe17] text-black shadow-lg shadow-[#d1fe17]/20 hover:scale-105'
                  }`}
                >
                  {isTimerRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                </button>

                <button
                  onClick={() => {
                    setIsTimerRunning(false);
                    setTimerSeconds(initialIntervalSec);
                    setTimerMode('trabajo');
                  }}
                  className="w-10 h-10 rounded-xl bg-[#18181b] border border-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-all"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* PRESETS DE TIEMPO HIIT */}
            <div className="flex gap-1.5 mb-3">
              {[
                { label: '30s Wall-Sit', sec: 30 },
                { label: '45s TUT Plancha', sec: 45 },
                { label: '60s Isometría', sec: 60 },
                { label: '15s Descanso', sec: 15 }
              ].map((pst, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setIsTimerRunning(false);
                    setTimerSeconds(pst.sec);
                    setInitialIntervalSec(pst.sec);
                    setTimerMode(pst.sec === 15 ? 'descanso' : 'trabajo');
                  }}
                  className={`text-[9px] font-mono px-2 py-1 rounded-lg border transition-all ${
                    timerSeconds === pst.sec
                      ? 'bg-[#d1fe17]/20 border-[#d1fe17] text-[#d1fe17] font-bold'
                      : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {pst.label}
                </button>
              ))}
            </div>

            {/* LISTA DE BLOQUES Y EJERCICIOS ADAPTADOS */}
            <div className="space-y-3">
              {adaptedRoutine.activeWorkoutBlocks.map((block: WorkoutBlock, bIdx: number) => (
                <div key={block.id || bIdx} className="p-3 rounded-xl bg-[#18181b] border border-zinc-800">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[#d1fe17]/20 text-[#d1fe17] font-bold uppercase">
                        Bloque {bIdx + 1}
                      </span>
                      <h4 className="text-xs font-mono font-bold text-white">
                        {block.name}
                      </h4>
                    </div>
                    <span className="text-[9px] font-mono text-zinc-400">
                      {block.targetRepsOrDuration}
                    </span>
                  </div>

                  <p className="text-[10px] text-zinc-400 font-mono mb-2">
                    {block.description}
                  </p>

                  {/* Ejercicios del bloque */}
                  <div className="space-y-2">
                    {block.exercises.map((ex: WorkoutExercise, exIdx: number) => {
                      const totalSets = ex.sets || 3;
                      return (
                        <div
                          key={exIdx}
                          className="p-2.5 rounded-lg bg-[#0e0e11] border border-zinc-800/80 flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold text-zinc-200">
                              {ex.name}
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                              {ex.equipment.replace(/_/g, ' ')}
                            </span>
                          </div>

                          <p className="text-[10px] text-zinc-400 font-sans italic">
                            💡 Coaching: {ex.coachingCue}
                          </p>

                          {/* Checklist de series interactivas */}
                          <div className="flex items-center gap-2 pt-1 border-t border-zinc-800/60">
                            <span className="text-[9px] font-mono text-zinc-400">Series:</span>
                            <div className="flex gap-1.5">
                              {Array.from({ length: totalSets }).map((_, sIdx) => {
                                const setNum = sIdx + 1;
                                const setKey = `ex-${bIdx}-${exIdx}-set-${setNum}`;
                                const isDone = !!completedSets[setKey];

                                return (
                                  <button
                                    key={setNum}
                                    onClick={() => {
                                      setCompletedSets((prev) => ({
                                        ...prev,
                                        [setKey]: !prev[setKey]
                                      }));
                                      if (!isDone) {
                                        playBeep(1200, 0.08);
                                      }
                                    }}
                                    className={`text-[9px] font-mono px-2 py-0.5 rounded border flex items-center gap-1 transition-all ${
                                      isDone
                                        ? 'bg-[#d1fe17] border-[#d1fe17] text-black font-black'
                                        : 'bg-[#18181b] border-zinc-700 text-zinc-400 hover:text-white'
                                    }`}
                                  >
                                    <span>S{setNum}</span>
                                    {isDone && <Check className="w-2.5 h-2.5" />}
                                  </button>
                                );
                              })}
                            </div>
                            <span className="text-[9px] font-mono text-zinc-400 ml-auto">
                              {ex.reps ? `${ex.reps} reps` : `${ex.durationSec || 30}s`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* SUB-TAB 2: FÍSICA DE TIRO FIBA (PHYSICS SHOT MAP)              */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'tiro_fisica' && (
        <PhysicsShotMap
          initialAthleteHeightCm={activePlayer?.heightCm || 175}
          athleteDna={athleteDna}
        />
      )}

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* SUB-TAB 3: COMBINE OFICIAL 55 TIROS & SALTO                   */}
      {/* ══════════════════════════════════════════════════════════════ */}
      {activeSubTab === 'combine' && (
        <InitialCombineModule
          athleteId={activePlayer?.id || 'ww-athlete-01'}
          initialGender={gender}
          initialAgeGroup={ageGroup}
        />
      )}
    </div>
  );
}
