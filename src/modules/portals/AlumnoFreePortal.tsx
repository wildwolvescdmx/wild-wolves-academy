'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Target, 
  Sparkles, 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  CheckCircle2, 
  XCircle, 
  Flame, 
  Layers, 
  Lock, 
  Zap, 
  ChevronRight, 
  ArrowUpRight, 
  Activity, 
  Clock,
  Shield,
  Sword,
  Info
} from 'lucide-react';
import { CourtZoneId, TacticalPlay, Zone14Stats } from '../../types/wildwolves';
import { courtVoice } from '../../utils/courtVoice';
import { useSubscriptionTier } from '@/hooks/useSubscriptionTier';
import { OFFICIAL_WILD_WOLVES_PLAYBOOK } from '../../data/playbookData';

// Initial clean stats for 14 zones (Clean Slate - Day 1 Zero State)
const DEFAULT_14_ZONE_STATS: Record<CourtZoneId, { makes: number; attempts: number; name: string }> = {
  restricted_rim: { makes: 0, attempts: 0, name: 'Aro Restringido' },
  paint: { makes: 0, attempts: 0, name: 'Pintura / Poste' },
  elbow_left: { makes: 0, attempts: 0, name: 'Codo Izquierdo' },
  elbow_right: { makes: 0, attempts: 0, name: 'Codo Derecho' },
  mid_left: { makes: 0, attempts: 0, name: 'Media Izquierda' },
  mid_center: { makes: 0, attempts: 0, name: 'Tiro Libre Frontal' },
  mid_right: { makes: 0, attempts: 0, name: 'Media Derecha' },
  short_corner_left: { makes: 0, attempts: 0, name: 'Línea Base Corta Izq' },
  short_corner_right: { makes: 0, attempts: 0, name: 'Línea Base Corta Der' },
  three_corner_left: { makes: 0, attempts: 0, name: 'Triple Esquina Izq' },
  three_wing_left: { makes: 0, attempts: 0, name: 'Triple Ala Izq' },
  three_top_key: { makes: 0, attempts: 0, name: 'Triple Central Top' },
  three_wing_right: { makes: 0, attempts: 0, name: 'Triple Ala Der' },
  three_corner_right: { makes: 0, attempts: 0, name: 'Triple Esquina Der' },
  spot_corner_left: { makes: 0, attempts: 0, name: 'Spot Esquina Izq' },
  spot_wing_left: { makes: 0, attempts: 0, name: 'Spot Ala Izq' },
  spot_top_key: { makes: 0, attempts: 0, name: 'Spot Top Key' },
  spot_wing_right: { makes: 0, attempts: 0, name: 'Spot Ala Der' },
  spot_corner_right: { makes: 0, attempts: 0, name: 'Spot Esquina Der' },
};

// UI zones definition for SVG half-court representation
interface ZoneSVGDef {
  id: CourtZoneId;
  name: string;
  path: string;
  labelX: number;
  labelY: number;
}

const COURT_ZONES_SVG: ZoneSVGDef[] = [
  // 1. Restricted rim
  {
    id: 'restricted_rim',
    name: 'Aro Restringido',
    path: 'M 44,14 A 6,6 0 0,0 56,14 Z',
    labelX: 50,
    labelY: 17,
  },
  // 2. Paint
  {
    id: 'paint',
    name: 'Pintura',
    path: 'M 36,4 L 64,4 L 64,42 L 36,42 Z',
    labelX: 50,
    labelY: 28,
  },
  // 3. Mid Center (Free Throw Line area)
  {
    id: 'mid_center',
    name: 'Tiro Libre',
    path: 'M 36,42 A 14,14 0 0,0 64,42 Z',
    labelX: 50,
    labelY: 48,
  },
  // 4. Elbow Left
  {
    id: 'elbow_left',
    name: 'Codo Izq',
    path: 'M 22,36 L 36,36 L 36,48 L 22,48 Z',
    labelX: 29,
    labelY: 42,
  },
  // 5. Elbow Right
  {
    id: 'elbow_right',
    name: 'Codo Der',
    path: 'M 64,36 L 78,36 L 78,48 L 64,48 Z',
    labelX: 71,
    labelY: 42,
  },
  // 6. Mid Left
  {
    id: 'mid_left',
    name: 'Media Izq',
    path: 'M 14,24 L 36,24 L 36,36 L 14,36 Z',
    labelX: 25,
    labelY: 30,
  },
  // 7. Mid Right
  {
    id: 'mid_right',
    name: 'Media Der',
    path: 'M 64,24 L 86,24 L 86,36 L 64,36 Z',
    labelX: 75,
    labelY: 30,
  },
  // 8. Short Corner Left
  {
    id: 'short_corner_left',
    name: 'Esquina Corta Izq',
    path: 'M 14,4 L 36,4 L 36,24 L 14,24 Z',
    labelX: 25,
    labelY: 14,
  },
  // 9. Short Corner Right
  {
    id: 'short_corner_right',
    name: 'Esquina Corta Der',
    path: 'M 64,4 L 86,4 L 86,24 L 64,24 Z',
    labelX: 75,
    labelY: 14,
  },
  // 10. Three Corner Left
  {
    id: 'three_corner_left',
    name: 'Triple Esq Izq',
    path: 'M 2,4 L 14,4 L 14,24 L 2,24 Z',
    labelX: 8,
    labelY: 14,
  },
  // 11. Three Wing Left
  {
    id: 'three_wing_left',
    name: 'Triple Ala Izq',
    path: 'M 2,24 L 14,24 L 24,56 L 6,66 Z',
    labelX: 14,
    labelY: 46,
  },
  // 12. Three Top of Key
  {
    id: 'three_top_key',
    name: 'Triple Central Top',
    path: 'M 24,56 L 76,56 L 80,82 L 20,82 Z',
    labelX: 50,
    labelY: 68,
  },
  // 13. Three Wing Right
  {
    id: 'three_wing_right',
    name: 'Triple Ala Der',
    path: 'M 86,24 L 98,24 L 94,66 L 76,56 Z',
    labelX: 86,
    labelY: 46,
  },
  // 14. Three Corner Right
  {
    id: 'three_corner_right',
    name: 'Triple Esq Der',
    path: 'M 86,4 L 98,4 L 98,24 L 86,24 Z',
    labelX: 92,
    labelY: 14,
  },
];

export default function AlumnoFreePortal() {
  const { setMode } = useSubscriptionTier();

  // 1. STATS DE TIRO MANUAL POR ZONAS (14 ZONAS)
  const [zoneStats, setZoneStats] = useState(DEFAULT_14_ZONE_STATS);
  const [selectedZoneId, setSelectedZoneId] = useState<CourtZoneId>('three_top_key');

  // Totales
  const totalMakes = Object.values(zoneStats).reduce((acc, curr) => acc + curr.makes, 0);
  const totalAttempts = Object.values(zoneStats).reduce((acc, curr) => acc + curr.attempts, 0);
  const globalPct = totalAttempts > 0 ? Math.round((totalMakes / totalAttempts) * 100) : 0;

  // Registrar tiro manual
  const handleLogShot = (isMake: boolean) => {
    setZoneStats(prev => {
      const current = prev[selectedZoneId] || { makes: 0, attempts: 0, name: selectedZoneId };
      const updated = {
        ...current,
        makes: isMake ? current.makes + 1 : current.makes,
        attempts: current.attempts + 1,
      };
      return { ...prev, [selectedZoneId]: updated };
    });

    if (isMake) {
      courtVoice.playMakeChime();
    } else {
      courtVoice.playMissThump();
    }
  };

  const handleResetSelectedZone = () => {
    setZoneStats(prev => ({
      ...prev,
      [selectedZoneId]: { ...prev[selectedZoneId], makes: 0, attempts: 0 },
    }));
  };

  // Color Hooper AI / Statastic Hot-Cold
  const getZoneColor = (zoneId: CourtZoneId) => {
    const stat = zoneStats[zoneId];
    if (!stat || stat.attempts === 0) return '#1e1e24';
    const pct = (stat.makes / stat.attempts) * 100;
    if (pct >= 50) return '#ef4444'; // Hot / Red
    if (pct >= 35) return '#eab308'; // Mid / Gold-Lime
    return '#0284c7'; // Cold / Blue
  };

  // 2. TIMER HIIT DE SALTO DE CUERDA (CON WEB AUDIO BEEPS)
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [timerPhase, setTimerPhase] = useState<'work' | 'rest'>('work');
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [totalRounds, setTotalRounds] = useState<number>(5);
  const [workSeconds, setWorkSeconds] = useState<number>(30);
  const [restSeconds, setRestSeconds] = useState<number>(15);
  const [timeLeft, setTimeLeft] = useState<number>(30);

  // Web Audio Beeper for HIIT
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playHiitBeep = (freq = 880, duration = 0.15) => {
    try {
      if (typeof window === 'undefined') return;
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  };

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (timerActive) {
      interval = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 4 && prev > 1) {
            // Countdown beep 3, 2, 1
            playHiitBeep(600, 0.1);
          }
          if (prev <= 1) {
            // Phase switch
            if (timerPhase === 'work') {
              playHiitBeep(440, 0.4); // Rest sound
              setTimerPhase('rest');
              return restSeconds;
            } else {
              // Rest finished -> Next round or finish
              if (currentRound >= totalRounds) {
                setTimerActive(false);
                playHiitBeep(1200, 0.6); // Finish fanfare
                courtVoice.speak('¡Excelente rutina de cuerda completada!');
                return workSeconds;
              } else {
                playHiitBeep(980, 0.4); // Start work sound
                setCurrentRound(r => r + 1);
                setTimerPhase('work');
                return workSeconds;
              }
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerActive, timerPhase, currentRound, totalRounds, workSeconds, restSeconds]);

  const handleResetTimer = () => {
    setTimerActive(false);
    setTimerPhase('work');
    setCurrentRound(1);
    setTimeLeft(workSeconds);
  };

  // 3. PLAYBOOK TÁCTICO ANIMADO EMBEBIDO
  const [activePlayIndex, setActivePlayIndex] = useState<number>(0);
  const activePlay = OFFICIAL_WILD_WOLVES_PLAYBOOK[activePlayIndex] || OFFICIAL_WILD_WOLVES_PLAYBOOK[0];
  const [playStepIdx, setPlayStepIdx] = useState<number>(0);

  // 4. PAYWALL CARD CON PRUEBA FREE AGOTADA
  const freeCameraTrialUsed = true; // 1 de 1 prueba gratis consumida

  const currentZoneData = zoneStats[selectedZoneId] || { makes: 0, attempts: 0, name: selectedZoneId };
  const currentZonePct = currentZoneData.attempts > 0 
    ? Math.round((currentZoneData.makes / currentZoneData.attempts) * 100) 
    : 0;

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* HEADER DEL PORTAL ALUMNO FREE */}
      <div className="p-3 bg-gradient-to-r from-[#121215] to-[#18181f] border border-[#27272a] rounded-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#d1fe17]/20 border border-[#d1fe17]/40 flex items-center justify-center text-[#d1fe17] font-black text-xs font-mono">
            FREE
          </div>
          <div>
            <h2 className="text-xs font-black uppercase text-white tracking-tight flex items-center gap-1.5">
              Portal Alumno • Club Free
            </h2>
            <p className="text-[10px] text-zinc-400 font-mono">
              Carmen Serdán // Registro Manual & Drills
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">TC% Global</span>
          <span className="text-sm font-black font-mono text-[#d1fe17]">{globalPct}%</span>
          <span className="text-[8px] font-mono text-zinc-500 block">({totalMakes}/{totalAttempts})</span>
        </div>
      </div>

      {/* 1. SHOT CHART MANUAL TAP-TO-LOG (14 ZONAS HOOPER AI / STATASTIC) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#d1fe17]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Shot Chart 14 Zonas (Tap-to-Log)
            </h3>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
            Toca una zona
          </span>
        </div>

        {/* Cancha SVG interactiva */}
        <div className="relative w-full aspect-[4/3] bg-[#0c0d10] border border-[#27272a] rounded-xl overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 85">
            {/* Líneas de duela */}
            <rect x="2" y="2" width="96" height="81" fill="#090a0d" stroke="#27272a" strokeWidth="1" />
            <line x1="44" y1="4" x2="56" y2="4" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="50" cy="8" r="3" fill="none" stroke="#f97316" strokeWidth="1.2" />

            {/* Zonas interactivas coloreadas según hot/cold */}
            {COURT_ZONES_SVG.map((zone) => {
              const isSelected = selectedZoneId === zone.id;
              const fillColor = getZoneColor(zone.id);
              const stat = zoneStats[zone.id];
              const pct = stat && stat.attempts > 0 ? Math.round((stat.makes / stat.attempts) * 100) : null;

              return (
                <g key={zone.id} onClick={() => setSelectedZoneId(zone.id)} className="cursor-pointer">
                  <path
                    d={zone.path}
                    fill={fillColor}
                    fillOpacity={isSelected ? 0.85 : 0.5}
                    stroke={isSelected ? '#d1fe17' : '#3f3f46'}
                    strokeWidth={isSelected ? 2 : 1}
                    className="transition-all duration-200 hover:fill-opacity-90"
                  />
                  <text
                    x={zone.labelX}
                    y={zone.labelY}
                    fill="#ffffff"
                    fontSize="3.2"
                    fontWeight="bold"
                    textAnchor="middle"
                    pointerEvents="none"
                    className="font-mono"
                  >
                    {pct !== null ? `${pct}%` : '-'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Zona Seleccionada y Botones Tap-to-Log */}
        <div className="mt-3 p-2.5 bg-[#09090b] rounded-xl border border-[#27272a] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] text-zinc-400 font-mono block">Zona Activa:</span>
            <span className="text-xs font-bold text-white truncate block">
              {currentZoneData.name}
            </span>
            <span className="text-[10px] font-mono text-[#d1fe17]">
              {currentZoneData.makes} / {currentZoneData.attempts} ({currentZonePct}%)
            </span>
          </div>

          {/* Botones de acción rápida +1 Encestado / +1 Fallado */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => handleLogShot(true)}
              type="button"
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-black border border-emerald-500/40 text-xs font-bold font-mono transition flex items-center gap-1 active:scale-95"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>+1 Acertado</span>
            </button>
            <button
              onClick={() => handleLogShot(false)}
              type="button"
              className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/40 text-xs font-bold font-mono transition flex items-center gap-1 active:scale-95"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>+1 Fallo</span>
            </button>
            <button
              onClick={handleResetSelectedZone}
              type="button"
              className="p-1.5 rounded-xl bg-[#18181b] hover:bg-zinc-800 text-zinc-400 hover:text-white border border-[#27272a] text-xs transition"
              title="Reiniciar zona"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Leyenda Hot-Cold */}
        <div className="mt-2 flex items-center justify-between text-[9px] font-mono text-zinc-400 pt-1">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#ef4444]" />
              <span>Caliente (≥50%)</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#eab308]" />
              <span>Media (35-49%)</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#0284c7]" />
              <span>Fría (&lt;35%)</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. JUMP-ROPE HIIT TIMER CON WEB AUDIO BEEPS */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Timer HIIT • Salto de Cuerda
            </h3>
          </div>
          <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
            timerPhase === 'work'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
          }`}>
            {timerPhase === 'work' ? '🔥 TRABAJO' : '⏸️ DESCANSO'}
          </span>
        </div>

        <div className="bg-[#09090b] rounded-xl border border-[#27272a] p-3 text-center">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 mb-1">
            <span>RONDA {currentRound} / {totalRounds}</span>
            <span>{timerPhase === 'work' ? 'Cuerda Alta Velocidad' : 'Recuperación'}</span>
          </div>

          {/* Gran reloj visible bajo el sol */}
          <div className={`text-4xl font-black font-mono tabular-nums my-1 ${
            timerPhase === 'work' ? 'text-emerald-400' : 'text-amber-400'
          }`}>
            00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
          </div>

          {/* Barra de progreso */}
          <div className="w-full bg-[#1e1e24] h-2 rounded-full overflow-hidden my-2 border border-[#27272a]">
            <div
              className={`h-full transition-all duration-300 ${
                timerPhase === 'work' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{
                width: `${(timeLeft / (timerPhase === 'work' ? workSeconds : restSeconds)) * 100}%`,
              }}
            />
          </div>

          {/* Controles del Timer */}
          <div className="flex items-center justify-center gap-2 mt-2">
            <button
              onClick={() => setTimerActive(!timerActive)}
              type="button"
              className={`px-4 py-2 rounded-xl text-xs font-black font-mono transition flex items-center gap-1.5 ${
                timerActive
                  ? 'bg-amber-400 text-black shadow-lg shadow-amber-400/20'
                  : 'bg-[#d1fe17] text-black shadow-lg shadow-lime-400/20 hover:brightness-110'
              }`}
            >
              {timerActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-black" />}
              <span>{timerActive ? 'Pausar' : 'Iniciar Rutina'}</span>
            </button>

            <button
              onClick={handleResetTimer}
              type="button"
              className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 text-zinc-300 border border-[#27272a] transition"
              title="Reiniciar timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => playHiitBeep(880, 0.2)}
              type="button"
              className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 text-zinc-300 border border-[#27272a] transition"
              title="Probar sonido de campana"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. PLAYBOOK TÁCTICO ANIMADO EMBEBIDO */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Playbook Táctico Carmen Serdán
            </h3>
          </div>
          <span className="text-[9px] font-mono text-zinc-400">
            {activePlay.type === 'ofensiva' ? '⚔️ Ofensiva' : '🛡️ Defensiva'}
          </span>
        </div>

        {/* Selector de jugada */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
          {OFFICIAL_WILD_WOLVES_PLAYBOOK.slice(0, 4).map((play, idx) => (
            <button
              key={play.id}
              onClick={() => {
                setActivePlayIndex(idx);
                setPlayStepIdx(0);
              }}
              type="button"
              className={`px-2.5 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition border shrink-0 ${
                activePlayIndex === idx
                  ? 'bg-[#1e1e24] text-[#d1fe17] border-[#d1fe17]'
                  : 'bg-[#09090b] text-zinc-400 border-[#27272a] hover:text-white'
              }`}
            >
              {play.name}
            </button>
          ))}
        </div>

        {/* Descripción del paso activo */}
        <div className="p-2 bg-[#09090b] rounded-xl border border-[#27272a] mt-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono text-[#d1fe17] font-bold">
              Paso {activePlay.steps[playStepIdx]?.stepNumber || 1} de {activePlay.steps.length}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPlayStepIdx(p => Math.max(0, p - 1))}
                disabled={playStepIdx === 0}
                type="button"
                className="px-2 py-0.5 rounded bg-[#18181b] text-xs font-mono disabled:opacity-40 border border-[#27272a]"
              >
                ◀ Ant
              </button>
              <button
                onClick={() => setPlayStepIdx(p => Math.min(activePlay.steps.length - 1, p + 1))}
                disabled={playStepIdx >= activePlay.steps.length - 1}
                type="button"
                className="px-2 py-0.5 rounded bg-[#18181b] text-xs font-mono disabled:opacity-40 border border-[#27272a]"
              >
                Sig ▶
              </button>
            </div>
          </div>
          <p className="text-[10px] text-zinc-300 leading-relaxed">
            {activePlay.steps[playStepIdx]?.description || activePlay.description}
          </p>
        </div>
      </div>

      {/* 4. PAYWALL CARD DE ALTA CONVERSIÓN TRAS 1 PRUEBA DE CÁMARA */}
      <div className="bg-gradient-to-b from-[#18181f] via-[#121215] to-[#09090b] border-2 border-amber-500/50 rounded-2xl p-4 shadow-2xl relative overflow-hidden">
        {/* Glow de fondo */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40 uppercase flex items-center gap-1">
            <Zap className="w-3 h-3" />
            1 / 1 Prueba Gratuita Utilizada
          </span>
          <Lock className="w-4 h-4 text-amber-400" />
        </div>

        <h3 className="text-sm font-black text-white uppercase tracking-tight">
          🐺 Sube a Alpha Lab Pro para Desbloquear Cámara IA
        </h3>
        <p className="text-[11px] text-zinc-300 mt-1 leading-snug">
          Tu prueba de visión computacional ha finalizado. Desbloquea la suite completa de alto rendimiento utilizada por entrenadores profesionales:
        </p>

        {/* Lista de beneficios de alto valor */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Telemetría avanzada eFG% y True Shooting (TS%) en tiempo real.</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Slow-Motion Instantáneo 0.5x con esqueleto Swish/Kima de 33 articulaciones.</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Radar comparativo vs Stephen Curry, Damian Lillard y Nikola Jokić.</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-200">
            <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Plan adaptativo Pure Sweat que distingue fatiga vs fallas mecánicas.</span>
          </div>
        </div>

        {/* Botón CTA de Pago / Desbloqueo */}
        <div className="mt-4 pt-3 border-t border-[#27272a] flex items-center justify-between gap-3">
          <div>
            <span className="text-[9px] font-mono text-zinc-400 uppercase block">Plan Mensual</span>
            <div className="flex items-baseline gap-1">
              <span className="text-base font-black text-white font-mono">$199</span>
              <span className="text-[9px] font-mono text-amber-400">MXN/mes</span>
            </div>
          </div>

          <button
            onClick={() => {
              setMode('pro');
              courtVoice.playMakeChime();
              courtVoice.speak('¡Bienvenido a Alpha Lab Pro!');
            }}
            type="button"
            className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-[#d1fe17] text-black font-black text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg shadow-amber-400/20 hover:brightness-110 active:scale-95 transition"
          >
            <span>Desbloquear Alpha Pro</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
