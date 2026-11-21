'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Dumbbell, 
  Flame, 
  Clock, 
  Check, 
  Users, 
  Award,
  ChevronRight,
  Sparkles,
  Volume2
} from 'lucide-react';
import { Division, DrillRoutine, PlayerProfile } from '../../types/wildwolves';
import { SEED_DRILLS } from '../../store/useWildWolvesStore';

interface EntrenosModuleProps {
  players: PlayerProfile[];
  activeDivision: Division | 'Todas';
}

export default function EntrenosModule({ players, activeDivision }: EntrenosModuleProps) {
  const [drills, setDrills] = useState<DrillRoutine[]>(SEED_DRILLS);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [activeDrill, setActiveDrill] = useState<DrillRoutine>(SEED_DRILLS[0]);

  // Temporizador de Intervalos (Work / Rest)
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [timerPhase, setTimerPhase] = useState<'work' | 'rest'>('work');
  const [secondsLeft, setSecondsLeft] = useState<number>(activeDrill.workSeconds);

  // Asignar rutina modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignedSuccess, setAssignedSuccess] = useState<string | null>(null);

  const categories = [
    'Todas',
    'Mecánica de Tiro',
    'Manejo de Balón',
    'Agilidad y Pliometría',
    'Acondicionamiento con Cuerda',
    'Planes por Posición'
  ];

  // Sonido Web Audio API para beeps de intervalo
  const playBeep = (freq: number = 880, durationMs: number = 150) => {
    try {
      if (typeof window === 'undefined') return;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {}
  };

  // Efecto del Temporizador
  useEffect(() => {
    let interval: any = null;
    if (isRunning && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft(prev => prev - 1);
      }, 1000);
    } else if (isRunning && secondsLeft === 0) {
      playBeep(timerPhase === 'work' ? 520 : 980, 300);
      if (timerPhase === 'work') {
        setTimerPhase('rest');
        setSecondsLeft(activeDrill.restSeconds);
      } else {
        if (currentRound < activeDrill.rounds) {
          setCurrentRound(prev => prev + 1);
          setTimerPhase('work');
          setSecondsLeft(activeDrill.workSeconds);
        } else {
          setIsRunning(false);
          playBeep(1200, 600);
        }
      }
    }
    return () => clearInterval(interval);
  }, [isRunning, secondsLeft, timerPhase, currentRound, activeDrill]);

  const selectDrill = (drill: DrillRoutine) => {
    setActiveDrill(drill);
    setIsRunning(false);
    setCurrentRound(1);
    setTimerPhase('work');
    setSecondsLeft(drill.workSeconds);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setCurrentRound(1);
    setTimerPhase('work');
    setSecondsLeft(activeDrill.workSeconds);
  };

  const filteredDrills = selectedCategory === 'Todas'
    ? drills
    : drills.filter(d => d.category === selectedCategory);

  const handleAssignToDivision = (div: string) => {
    setAssignedSuccess(`Rutina asignada exitosamente a la división: ${div}`);
    setTimeout(() => {
      setAssignedSuccess(null);
      setIsAssignModalOpen(false);
    }, 1400);
  };

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* 1. INTERVAL TIMER COURT-SIDE */}
      <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-5 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-[#27272a]">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider ${
              timerPhase === 'work' 
                ? 'bg-[#d1fe17]/20 text-[#d1fe17] border border-[#d1fe17]/40' 
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
            }`}>
              {timerPhase === 'work' ? 'FASE ACTIVA (TRABAJO)' : 'RECUPERACIÓN (DESCANSO)'}
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              Ronda {currentRound} / {activeDrill.rounds}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
            <Volume2 className="w-3.5 h-3.5 text-[#d1fe17]" />
            <span>Beep Activo</span>
          </div>
        </div>

        {/* Display del Tiempo */}
        <div className="py-6 text-center">
          <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mb-1">
            {activeDrill.title}
          </div>
          <div className={`text-6xl sm:text-7xl font-black font-mono tracking-tight tabular-nums ${
            timerPhase === 'work' ? 'text-white' : 'text-cyan-400'
          }`}>
            00:{secondsLeft < 10 ? `0${secondsLeft}` : secondsLeft}
          </div>
          <div className="text-xs text-zinc-400 font-mono mt-1">
            Intensidad: <span className="text-[#d1fe17] font-bold">{activeDrill.intensity}</span> • Duración Estimada: {activeDrill.durationMinutes} min
          </div>
        </div>

        {/* Controles del Temporizador */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`col-span-2 py-3.5 rounded-2xl font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition min-h-[48px] shadow-lg ${
              isRunning 
                ? 'bg-amber-500 text-black shadow-amber-500/20' 
                : 'bg-[#d1fe17] text-black shadow-[0_0_20px_rgba(209,254,23,0.3)]'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5 fill-current" />
                <span>Pausar Intervalo</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>Iniciar Rutina</span>
              </>
            )}
          </button>

          <button
            onClick={resetTimer}
            className="bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-zinc-300 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 transition min-h-[48px]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reiniciar</span>
          </button>
        </div>
      </div>

      {/* 2. ACCIÓN RÁPIDA: ASIGNAR RUTINA A DIVISIÓN O JUGADORES */}
      <div className="flex items-center justify-between bg-[#121215] border border-[#27272a] p-3 rounded-2xl">
        <div>
          <span className="text-xs font-bold text-white block">
            Asignar Rutina en Duela
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">
            Programa semanal para {activeDivision === 'Todas' ? 'todas las divisiones' : `División ${activeDivision}`}
          </span>
        </div>
        <button
          onClick={() => setIsAssignModalOpen(true)}
          className="bg-[#d1fe17]/10 hover:bg-[#d1fe17]/20 border border-[#d1fe17]/40 text-[#d1fe17] text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition min-h-[40px]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Asignar</span>
        </button>
      </div>

      {/* 3. FILTRO DE CATEGORÍAS DE ENTRENAMIENTO */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[40px] ${
              selectedCategory === cat 
                ? 'bg-[#d1fe17] text-black shadow-[0_0_12px_rgba(209,254,23,0.25)]' 
                : 'bg-[#121215] text-zinc-400 border border-[#27272a] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 4. LISTA DE RUTINAS Y DRILLS */}
      <div className="space-y-3">
        {filteredDrills.map((drill) => {
          const isSelected = activeDrill.id === drill.id;

          return (
            <div
              key={drill.id}
              onClick={() => selectDrill(drill)}
              className={`bg-[#121215] border rounded-2xl p-4 transition-all cursor-pointer ${
                isSelected 
                  ? 'border-[#d1fe17] shadow-[0_0_20px_rgba(209,254,23,0.15)] bg-gradient-to-r from-[#121215] to-[#181a14]' 
                  : 'border-[#27272a] hover:border-zinc-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono text-[#d1fe17] font-bold px-2 py-0.5 rounded-full bg-[#d1fe17]/10 border border-[#d1fe17]/20">
                      {drill.category}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {drill.durationMinutes} min • {drill.rounds} Rondas
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white tracking-tight">
                    {drill.title}
                  </h4>
                  <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                    {drill.description}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                    drill.intensity === 'Intensiva' 
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {drill.intensity}
                  </span>
                  <div className="text-[10px] font-mono text-zinc-500 mt-2">
                    {drill.workSeconds}s T / {drill.restSeconds}s D
                  </div>
                </div>
              </div>

              {/* Instrucciones desplegadas en rutina activa */}
              {isSelected && (
                <div className="mt-4 pt-3 border-t border-[#27272a] space-y-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block font-bold">
                    Protocolo de Ejecución:
                  </span>
                  {drill.instructions.map((inst, idx) => (
                    <div key={idx} className="text-xs text-zinc-300 flex items-start gap-2">
                      <span className="text-[#d1fe17] font-mono font-bold">•</span>
                      <span>{inst}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MODAL ASIGNAR RUTINA */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-[#d1fe17]" />
              Asignar {activeDrill.title}
            </h3>
            <p className="text-xs text-zinc-400">
              Selecciona el grupo o división al que se asignará esta rutina para la sesión de hoy:
            </p>

            {assignedSuccess ? (
              <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs font-bold text-center">
                {assignedSuccess}
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={() => handleAssignToDivision('Juvenil')}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-xs font-bold text-left flex items-center justify-between text-white"
                >
                  <span>División Juvenil</span>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </button>
                <button
                  onClick={() => handleAssignToDivision('Varonil')}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-xs font-bold text-left flex items-center justify-between text-white"
                >
                  <span>División Varonil</span>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </button>
                <button
                  onClick={() => handleAssignToDivision('Femenil')}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#09090b] hover:bg-zinc-900 border border-[#27272a] text-xs font-bold text-left flex items-center justify-between text-white"
                >
                  <span>División Femenil</span>
                  <ChevronRight className="w-4 h-4 text-zinc-500" />
                </button>
                <button
                  onClick={() => handleAssignToDivision('Todas')}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#d1fe17] text-black text-xs font-black text-center mt-3"
                >
                  Asignar a Todo el Club
                </button>
              </div>
            )}

            <button
              onClick={() => setIsAssignModalOpen(false)}
              className="w-full text-center text-xs text-zinc-500 hover:text-white pt-2 block"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
