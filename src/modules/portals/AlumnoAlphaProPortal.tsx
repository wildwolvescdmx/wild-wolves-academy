'use client';

import React, { useState } from 'react';
import { 
  Sparkles, 
  Activity, 
  Video, 
  Crosshair, 
  Brain, 
  CheckCircle2, 
  XCircle, 
  Flame, 
  ChevronRight, 
  TrendingUp, 
  RotateCcw, 
  Play, 
  Pause, 
  Layers, 
  ShieldCheck, 
  Volume2, 
  SlidersHorizontal,
  Award
} from 'lucide-react';
import { CourtZoneId, Division, IdolId, Position } from '../../types/wildwolves';
import { courtVoice } from '../../utils/courtVoice';

// Idol Benchmarks Canonical Profiles
interface IdolData {
  id: IdolId;
  name: string;
  team: string;
  position: Position;
  fgPct: number;
  threePtPct: number;
  tsPct: number;
  efgPct: number;
  releaseAngle: number;
  releaseTime: number;
  signatureZone: string;
  avatarUrl: string;
}

const IDOL_BENCHMARKS: Record<IdolId, IdolData> = {
  curry: {
    id: 'curry',
    name: 'Stephen Curry',
    team: 'Golden State Warriors',
    position: 'Base',
    fgPct: 47.3,
    threePtPct: 42.6,
    tsPct: 62.6,
    efgPct: 58.1,
    releaseAngle: 54.0,
    releaseTime: 0.33,
    signatureZone: 'Triple Central & Esquinas',
    avatarUrl: '🐺',
  },
  lillard: {
    id: 'lillard',
    name: 'Damian Lillard',
    team: 'Milwaukee Bucks',
    position: 'Base',
    fgPct: 43.8,
    threePtPct: 37.1,
    tsPct: 58.8,
    efgPct: 52.8,
    releaseAngle: 51.5,
    releaseTime: 0.38,
    signatureZone: 'Deep 3 & Pull-up',
    avatarUrl: '🔥',
  },
  thompson: {
    id: 'thompson',
    name: 'Klay Thompson',
    team: 'Dallas Mavericks',
    position: 'Escolta',
    fgPct: 45.3,
    threePtPct: 41.3,
    tsPct: 57.5,
    efgPct: 55.0,
    releaseAngle: 53.0,
    releaseTime: 0.35,
    signatureZone: 'Catch & Shoot Esquinas',
    avatarUrl: '🎯',
  },
  booker: {
    id: 'booker',
    name: 'Devin Booker',
    team: 'Phoenix Suns',
    position: 'Escolta',
    fgPct: 46.4,
    threePtPct: 35.7,
    tsPct: 57.0,
    efgPct: 51.5,
    releaseAngle: 50.8,
    releaseTime: 0.42,
    signatureZone: 'Media Distancia / Codos',
    avatarUrl: '⚡',
  },
  tatum: {
    id: 'tatum',
    name: 'Jayson Tatum',
    team: 'Boston Celtics',
    position: 'Alero',
    fgPct: 46.0,
    threePtPct: 37.5,
    tsPct: 58.2,
    efgPct: 53.4,
    releaseAngle: 52.2,
    releaseTime: 0.45,
    signatureZone: 'Side Step 3 & Penetración',
    avatarUrl: '🍀',
  },
  durant: {
    id: 'durant',
    name: 'Kevin Durant',
    team: 'Phoenix Suns',
    position: 'Alero',
    fgPct: 50.1,
    threePtPct: 38.7,
    tsPct: 61.9,
    efgPct: 55.4,
    releaseAngle: 55.0,
    releaseTime: 0.40,
    signatureZone: 'Mid-Range Pull-up Inmarcable',
    avatarUrl: '🏹',
  },
  jokic: {
    id: 'jokic',
    name: 'Nikola Jokić',
    team: 'Denver Nuggets',
    position: 'Pívot',
    fgPct: 55.7,
    threePtPct: 35.0,
    tsPct: 63.5,
    efgPct: 58.9,
    releaseAngle: 56.2,
    releaseTime: 0.52,
    signatureZone: 'Sombor Shuffle & Pintura',
    avatarUrl: '🃏',
  },
  wembanyama: {
    id: 'wembanyama',
    name: 'Victor Wembanyama',
    team: 'San Antonio Spurs',
    position: 'Ala-Pívot',
    fgPct: 46.5,
    threePtPct: 33.0,
    tsPct: 56.5,
    efgPct: 52.0,
    releaseAngle: 58.0,
    releaseTime: 0.48,
    signatureZone: 'Pick & Pop & Tapón-Transición',
    avatarUrl: '👽',
  },
  clark: {
    id: 'clark',
    name: 'Caitlin Clark',
    team: 'Indiana Fever (WNBA)',
    position: 'Base',
    fgPct: 41.7,
    threePtPct: 34.4,
    tsPct: 58.3,
    efgPct: 52.1,
    releaseAngle: 52.8,
    releaseTime: 0.35,
    signatureZone: 'Logo 3 & Pick-and-Roll Assist',
    avatarUrl: '🎯',
  },
  wilson: {
    id: 'wilson',
    name: "A'ja Wilson",
    team: 'Las Vegas Aces (WNBA)',
    position: 'Ala-Pívot',
    fgPct: 51.8,
    threePtPct: 31.7,
    tsPct: 59.5,
    efgPct: 53.4,
    releaseAngle: 55.4,
    releaseTime: 0.44,
    signatureZone: 'Pintura, Poste Alto & Bloqueo',
    avatarUrl: '👑',
  },
  ionescu: {
    id: 'ionescu',
    name: 'Sabrina Ionescu',
    team: 'New York Liberty (WNBA)',
    position: 'Escolta',
    fgPct: 42.1,
    threePtPct: 36.8,
    tsPct: 57.0,
    efgPct: 53.2,
    releaseAngle: 53.2,
    releaseTime: 0.36,
    signatureZone: 'Triple en Carrera & Step-Back',
    avatarUrl: '🗽',
  },
  stewart: {
    id: 'stewart',
    name: 'Breanna Stewart',
    team: 'New York Liberty (WNBA)',
    position: 'Alero',
    fgPct: 47.1,
    threePtPct: 35.5,
    tsPct: 58.9,
    efgPct: 51.9,
    releaseAngle: 56.0,
    releaseTime: 0.42,
    signatureZone: 'Mid-Range Fadeaway & Transición',
    avatarUrl: '⚡',
  },
};

export default function AlumnoAlphaProPortal() {
  // Atleta activo simulado (Mateo Hernández - Juvenil)
  const athleteStats = {
    name: 'Mateo Hernández Vega',
    jersey: 7,
    division: 'Juvenil' as Division,
    position: 'Base' as Position,
    fgMade: 182,
    fgAttempted: 391,
    threeMade: 65,
    threeAttempted: 173,
    ftMade: 58,
    ftAttempted: 71,
    points: 487,
  };

  // 1. CÁLCULO DE TELEMETRÍA (eFG% y TS%)
  // eFG% = (FGM + 0.5 * 3PM) / FGA
  const rawEfg = ((athleteStats.fgMade + 0.5 * athleteStats.threeMade) / athleteStats.fgAttempted) * 100;
  const efgPct = Math.round(rawEfg * 10) / 10;

  // TS% = Points / (2 * (FGA + 0.44 * FTA))
  const rawTs = (athleteStats.points / (2 * (athleteStats.fgAttempted + 0.44 * athleteStats.ftAttempted))) * 100;
  const tsPct = Math.round(rawTs * 10) / 10;

  const fgPct = Math.round((athleteStats.fgMade / athleteStats.fgAttempted) * 1000) / 10;
  const threePtPct = Math.round((athleteStats.threeMade / athleteStats.threeAttempted) * 1000) / 10;

  // 14-Zone Splits
  const zoneSplits: { id: CourtZoneId; name: string; makes: number; attempts: number; pct: number }[] = [
    { id: 'restricted_rim', name: 'Aro Restringido', makes: 34, attempts: 48, pct: 70.8 },
    { id: 'paint', name: 'Pintura / Poste', makes: 26, attempts: 45, pct: 57.7 },
    { id: 'elbow_left', name: 'Codo Izquierdo', makes: 18, attempts: 38, pct: 47.3 },
    { id: 'elbow_right', name: 'Codo Derecho', makes: 20, attempts: 40, pct: 50.0 },
    { id: 'mid_left', name: 'Media Izquierda', makes: 12, attempts: 28, pct: 42.8 },
    { id: 'mid_center', name: 'Tiro Libre Frontal', makes: 28, attempts: 42, pct: 66.6 },
    { id: 'mid_right', name: 'Media Derecha', makes: 14, attempts: 31, pct: 45.1 },
    { id: 'short_corner_left', name: 'Línea Base Corta Izq', makes: 9, attempts: 22, pct: 40.9 },
    { id: 'short_corner_right', name: 'Línea Base Corta Der', makes: 11, attempts: 24, pct: 45.8 },
    { id: 'three_corner_left', name: 'Triple Esquina Izq', makes: 14, attempts: 36, pct: 38.8 },
    { id: 'three_wing_left', name: 'Triple Ala Izq', makes: 15, attempts: 44, pct: 34.0 },
    { id: 'three_top_key', name: 'Triple Central Top', makes: 18, attempts: 46, pct: 39.1 },
    { id: 'three_wing_right', name: 'Triple Ala Der', makes: 12, attempts: 39, pct: 30.7 },
    { id: 'three_corner_right', name: 'Triple Esquina Der', makes: 16, attempts: 38, pct: 42.1 },
  ];

  // 2. SLOW-MO SHOT SUMMARY (0.5x)
  const [isPlayingSlowMo, setIsPlayingSlowMo] = useState(false);
  const slowMoStats = {
    releaseAngleDeg: 52.4,
    releaseTimeSec: 0.64,
    apexHeightM: 3.45,
    elbowAngleDeg: 91.2,
    kneeAngleDeg: 118.5,
    lateralBalanceScore: 96,
  };

  // 3. COMPARATIVA ÍDOLOS NBA / FIBA
  const [selectedIdolId, setSelectedIdolId] = useState<IdolId>('curry');
  const [targetDivision, setTargetDivision] = useState<Division>('Juvenil');
  const idol = IDOL_BENCHMARKS[selectedIdolId];

  // Division Normalizer: Scales NBA benchmark to age-appropriate academy target
  const divisionNormalizerFactor = targetDivision === 'Juvenil' ? 0.86 : targetDivision === 'Femenil' ? 0.88 : 0.92;
  const normalizedIdolEfg = Math.round(idol.efgPct * divisionNormalizerFactor * 10) / 10;
  const normalizedIdol3P = Math.round(idol.threePtPct * divisionNormalizerFactor * 10) / 10;
  const normalizedIdolFg = Math.round(idol.fgPct * divisionNormalizerFactor * 10) / 10;

  // 4. PLAN ADAPTATIVO PURE SWEAT CHECKLIST
  const [planChecklist, setPlanChecklist] = useState<{ id: string; title: string; reps: string; done: boolean }[]>([
    { id: 'd1', title: 'Form Shooting a una mano (Aro Restringido)', reps: '3 series x 25 tiros', done: true },
    { id: 'd2', title: 'Codo 90° alineado tras drible en media distancia', reps: '50 tiros en codos', done: true },
    { id: 'd3', title: 'Pliometría & Cuerda: Intervalos 30s x 15s descanso', reps: '5 rondas completas', done: false },
    { id: 'd4', title: 'Triple esquina tras pase de escape (Catch & Shoot)', reps: '40 tiros por esquina', done: false },
    { id: 'd5', title: 'Tiros libres bajo fatiga (acumulada tras cardio)', reps: '20 tiros libres', done: false },
  ]);

  const toggleChecklist = (id: string) => {
    setPlanChecklist(prev => prev.map(item => item.id === id ? { ...item, done: !item.done } : item));
  };

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* HEADER ALPHA LAB PRO */}
      <div className="p-3 bg-gradient-to-r from-amber-950/40 via-[#18181f] to-[#121215] border border-amber-500/40 rounded-2xl flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-[#d1fe17] text-black font-black flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase text-white tracking-tight flex items-center gap-1.5">
              🐺 Alpha Lab Pro <span className="text-amber-400 font-mono">TELEMETRY</span>
            </h2>
            <p className="text-[10px] text-zinc-400 font-mono">
              {athleteStats.name} • #{athleteStats.jersey} {athleteStats.position}
            </p>
          </div>
        </div>

        <span className="text-[8px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-black border border-amber-500/40">
          PRO ACTIVO
        </span>
      </div>

      {/* 1. TELEMETRY CENTER (eFG%, TS%, 14-ZONE SPLITS) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Centro de Telemetría Avanzada
            </h3>
          </div>
          <span className="text-[9px] font-mono text-zinc-400">FIBA / NBA Analytics</span>
        </div>

        {/* Bento Grid Métricas Avanzadas */}
        <div className="grid grid-cols-2 gap-2">
          {/* eFG% */}
          <div className="bg-[#09090b] border border-amber-500/30 p-2.5 rounded-xl relative overflow-hidden">
            <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-wider block">
              Effective FG% (eFG%)
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-mono text-amber-400 tabular-nums">
                {efgPct}%
              </span>
              <span className="text-[9px] font-mono text-emerald-400 font-bold">+4.3% vs Prom</span>
            </div>
            <p className="text-[8px] font-mono text-zinc-500 mt-0.5">
              Pondera valor del triple (1.5x)
            </p>
          </div>

          {/* TS% */}
          <div className="bg-[#09090b] border border-[#d1fe17]/30 p-2.5 rounded-xl relative overflow-hidden">
            <span className="text-[9px] font-mono text-zinc-400 uppercase tracking-wider block">
              True Shooting% (TS%)
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-mono text-[#d1fe17] tabular-nums">
                {tsPct}%
              </span>
              <span className="text-[9px] font-mono text-emerald-400 font-bold">Elite Div</span>
            </div>
            <p className="text-[8px] font-mono text-zinc-500 mt-0.5">
              Eficiencia total (T2 + T3 + TL)
            </p>
          </div>

          {/* Standard FG% */}
          <div className="bg-[#09090b] border border-[#27272a] p-2.5 rounded-xl">
            <span className="text-[9px] font-mono text-zinc-400 uppercase block">TC% Convencional</span>
            <span className="text-xl font-black font-mono text-white tabular-nums">{fgPct}%</span>
            <span className="text-[8px] font-mono text-zinc-500 block">182 de 391 tiros</span>
          </div>

          {/* 3P% */}
          <div className="bg-[#09090b] border border-[#27272a] p-2.5 rounded-xl">
            <span className="text-[9px] font-mono text-zinc-400 uppercase block">Triple % (3P%)</span>
            <span className="text-xl font-black font-mono text-sky-400 tabular-nums">{threePtPct}%</span>
            <span className="text-[8px] font-mono text-zinc-500 block">65 de 173 triples</span>
          </div>
        </div>

        {/* 14-Zone Splits Desplegable / Carrusel */}
        <div className="mt-3 pt-2 border-t border-[#27272a]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold">
              Desglose 14 Zonas Carmen Serdán
            </span>
            <span className="text-[9px] font-mono text-amber-400">14 Áreas Calibradas</span>
          </div>

          <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 scrollbar-none">
            {zoneSplits.map((zone) => (
              <div
                key={zone.id}
                className="flex items-center justify-between p-1.5 rounded-lg bg-[#09090b] border border-[#27272a] text-xs font-mono"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${
                    zone.pct >= 50 ? 'bg-rose-500' : zone.pct >= 38 ? 'bg-amber-400' : 'bg-sky-400'
                  }`} />
                  <span className="text-[10px] text-zinc-300 truncate">{zone.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] text-zinc-500">{zone.makes}/{zone.attempts}</span>
                  <span className={`text-[10px] font-bold ${
                    zone.pct >= 50 ? 'text-rose-400' : zone.pct >= 38 ? 'text-amber-400' : 'text-sky-400'
                  }`}>
                    {zone.pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. SLOW-MO SHOT SUMMARY (0.5x REPLAY CON 33-POINT SKELETON) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Video className="w-4 h-4 text-rose-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Resumen Slow-Mo 0.5x • Último Tiro
            </h3>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
            Swish 33-Pose
          </span>
        </div>

        {/* Visualizador de esqueleto biomecánico */}
        <div className="relative w-full aspect-video bg-[#09090c] border border-[#27272a] rounded-xl overflow-hidden flex items-center justify-center">
          {/* Skeleton SVG overlay */}
          <svg className="w-full h-full" viewBox="0 0 200 120">
            {/* Canasta lateral */}
            <line x1="170" y1="20" x2="170" y2="50" stroke="#ef4444" strokeWidth="2" />
            <circle cx="155" cy="35" r="7" fill="none" stroke="#f97316" strokeWidth="1.5" />
            
            {/* Trayectoria arco parabólico */}
            <path
              d="M 60,70 Q 110,10 155,35"
              fill="none"
              stroke="#d1fe17"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              className={isPlayingSlowMo ? 'animate-pulse' : ''}
            />

            {/* Esqueleto simplificado de 33 articulaciones en postura de tiro */}
            {/* Cabeza */}
            <circle cx="60" cy="50" r="5" fill="#38bdf8" />
            {/* Tronco */}
            <line x1="60" y1="55" x2="60" y2="80" stroke="#38bdf8" strokeWidth="2" />
            {/* Brazo de tiro (Codo 91°) */}
            <line x1="60" y1="58" x2="72" y2="52" stroke="#d1fe17" strokeWidth="2.5" />
            <line x1="72" y1="52" x2="78" y2="38" stroke="#d1fe17" strokeWidth="2.5" />
            <circle cx="72" cy="52" r="3" fill="#ffffff" />
            <circle cx="78" cy="38" r="3" fill="#ffffff" />
            {/* Balón en punto de lanzamiento */}
            <circle cx="82" cy="32" r="6" fill="#f97316" stroke="#ffffff" strokeWidth="1" />
            {/* Piernas (Flexión 118°) */}
            <line x1="60" y1="80" x2="55" y2="95" stroke="#38bdf8" strokeWidth="2" />
            <line x1="55" y1="95" x2="58" y2="110" stroke="#38bdf8" strokeWidth="2" />
            <line x1="60" y1="80" x2="66" y2="95" stroke="#38bdf8" strokeWidth="2" />
            <line x1="66" y1="95" x2="68" y2="110" stroke="#38bdf8" strokeWidth="2" />
          </svg>

          {/* Botón flotante Play Slow-Mo */}
          <button
            onClick={() => {
              setIsPlayingSlowMo(!isPlayingSlowMo);
              if (!isPlayingSlowMo) {
                courtVoice.playMakeChime();
              }
            }}
            type="button"
            className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-black/80 hover:bg-[#d1fe17] text-white hover:text-black border border-[#27272a] text-[10px] font-mono font-bold flex items-center gap-1 transition backdrop-blur-md"
          >
            {isPlayingSlowMo ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{isPlayingSlowMo ? 'Pausar' : 'Replay 0.5x'}</span>
          </button>
        </div>

        {/* Métricas del disparo */}
        <div className="grid grid-cols-3 gap-2 mt-2.5 text-center">
          <div className="p-1.5 rounded-lg bg-[#09090b] border border-[#27272a]">
            <span className="text-[8px] font-mono text-zinc-400 uppercase block">Ángulo Salida</span>
            <span className="text-xs font-black font-mono text-[#d1fe17]">{slowMoStats.releaseAngleDeg}°</span>
            <span className="text-[8px] font-mono text-emerald-400 block">Óptimo (52°)</span>
          </div>

          <div className="p-1.5 rounded-lg bg-[#09090b] border border-[#27272a]">
            <span className="text-[8px] font-mono text-zinc-400 uppercase block">Velocidad</span>
            <span className="text-xs font-black font-mono text-white">{slowMoStats.releaseTimeSec}s</span>
            <span className="text-[8px] font-mono text-emerald-400 block">Rápido</span>
          </div>

          <div className="p-1.5 rounded-lg bg-[#09090b] border border-[#27272a]">
            <span className="text-[8px] font-mono text-zinc-400 uppercase block">Alineación Codo</span>
            <span className="text-xs font-black font-mono text-[#d1fe17]">{slowMoStats.elbowAngleDeg}°</span>
            <span className="text-[8px] font-mono text-emerald-400 block">Alineado 90°</span>
          </div>
        </div>

        {/* Feedback biomecánico */}
        <div className="mt-2 p-2 bg-[#09090b] rounded-xl border border-emerald-500/30 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <p className="text-[10px] text-zinc-300 leading-tight">
            <strong>Mecánica Óptima:</strong> Excelente fluidez cinética. El balón salió sin empuje anterior excesivo.
          </p>
        </div>
      </div>

      {/* 3. IDOL COMPARISON RADAR CONTAINER */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Crosshair className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Comparativa vs. Ídolo NBA / FIBA
            </h3>
          </div>
          <span className="text-[9px] font-mono text-purple-300">Target Normalizado</span>
        </div>

        {/* Selector de Ídolos */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
          {Object.values(IDOL_BENCHMARKS).map((bench) => (
            <button
              key={bench.id}
              onClick={() => {
                setSelectedIdolId(bench.id);
                courtVoice.speak(`Benchmark de ${bench.name} cargado`);
              }}
              type="button"
              className={`px-2.5 py-1 rounded-xl text-xs font-bold transition whitespace-nowrap border shrink-0 flex items-center gap-1 ${
                selectedIdolId === bench.id
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/60 shadow-sm'
                  : 'bg-[#09090b] text-zinc-400 border-[#27272a] hover:text-white'
              }`}
            >
              <span>{bench.avatarUrl}</span>
              <span>{bench.name}</span>
            </button>
          ))}
        </div>

        {/* Perfil del Ídolo y Normalizador de División */}
        <div className="mt-2 p-2.5 bg-[#09090b] rounded-xl border border-[#27272a]">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white flex items-center gap-1">
                {idol.name} <span className="text-[10px] text-zinc-400">({idol.team})</span>
              </span>
              <span className="text-[9px] font-mono text-zinc-400 block">
                Zona Firma: {idol.signatureZone}
              </span>
            </div>

            {/* Selector de división para normalizar */}
            <div className="flex rounded-lg bg-[#18181b] p-0.5 border border-[#27272a]">
              {(['Juvenil', 'Varonil', 'Femenil'] as Division[]).map((div) => (
                <button
                  key={div}
                  onClick={() => setTargetDivision(div)}
                  type="button"
                  className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold transition ${
                    targetDivision === div ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>
          </div>

          {/* Comparativa Cara a Cara */}
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs font-mono">
            <div className="p-1.5 rounded-lg bg-[#121215] border border-[#27272a]">
              <span className="text-[8px] text-zinc-400 block uppercase">Tu eFG%</span>
              <span className="text-sm font-black text-[#d1fe17]">{efgPct}%</span>
            </div>
            <div className="p-1.5 rounded-lg bg-[#121215] border border-purple-500/30">
              <span className="text-[8px] text-purple-300 block uppercase">Target {targetDivision}</span>
              <span className="text-sm font-black text-purple-300">{normalizedIdolEfg}%</span>
            </div>
            <div className="p-1.5 rounded-lg bg-[#121215] border border-[#27272a]">
              <span className="text-[8px] text-zinc-400 block uppercase">NBA Elite</span>
              <span className="text-sm font-black text-white">{idol.efgPct}%</span>
            </div>
          </div>

          {/* Brecha vs Ídolo Report Card */}
          <div className="mt-2.5 p-2 rounded-lg bg-purple-950/20 border border-purple-500/20">
            <span className="text-[9px] font-mono uppercase text-purple-300 font-bold block">
              📊 Brecha vs. {idol.name}:
            </span>
            <p className="text-[10px] text-zinc-300 mt-0.5 leading-snug">
              Tu eFG% actual ({efgPct}%) está a solo <strong>{(Math.abs(normalizedIdolEfg - efgPct)).toFixed(1)}%</strong> del target normalizado para {targetDivision}. Para alcanzar la consistencia de {idol.name}, la IA sugiere enfocar el volumen de tiros en las alas y acelerar el punto de soltada 0.08 segundos.
            </p>
          </div>
        </div>
      </div>

      {/* 4. ADAPTIVE WEEKLY PLAN CHECKLIST (PURE SWEAT) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Brain className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Plan Semanal Adaptativo • Pure Sweat
            </h3>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            Auto-Ajustado
          </span>
        </div>

        {/* Tarjeta explicativa: Por qué la IA ajustó tu plan hoy */}
        <div className="p-2.5 bg-[#09090b] rounded-xl border border-emerald-500/30 mb-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white mb-1">
            <Flame className="w-3.5 h-3.5 text-emerald-400" />
            <span>Por qué la IA ajustó tu plan hoy:</span>
          </div>
          <p className="text-[10px] text-zinc-300 leading-relaxed">
            Se detectó una leve <strong>Fatiga Acumulada</strong> en los últimos 15 tiros de la sesión previa (caída de 12% en precisión tras minuto 45). El plan ha priorizado drills de acondicionamiento pliométrico y saltos de cuerda antes de elevar el volumen de triples.
          </p>
        </div>

        {/* Checklist interactivo */}
        <div className="space-y-1.5">
          {planChecklist.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleChecklist(item.id)}
              className={`p-2.5 rounded-xl border transition flex items-center justify-between cursor-pointer ${
                item.done
                  ? 'bg-[#181e18] border-emerald-500/50 text-zinc-200'
                  : 'bg-[#09090b] border-[#27272a] hover:border-zinc-600 text-zinc-300'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 pr-2">
                <div className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 ${
                  item.done
                    ? 'bg-emerald-500 border-emerald-500 text-black'
                    : 'border-[#3f3f46] bg-[#121215]'
                }`}>
                  {item.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <span className={`text-xs font-bold block truncate ${item.done ? 'line-through text-zinc-400' : 'text-white'}`}>
                    {item.title}
                  </span>
                  <span className="text-[9px] font-mono text-zinc-500 block">
                    {item.reps}
                  </span>
                </div>
              </div>

              <span className={`text-[9px] font-mono px-2 py-0.5 rounded shrink-0 font-bold ${
                item.done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-400'
              }`}>
                {item.done ? 'COMPLETO' : 'PENDIENTE'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
