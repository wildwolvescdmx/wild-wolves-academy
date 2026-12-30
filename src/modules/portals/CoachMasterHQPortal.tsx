'use client';

import React, { useState } from 'react';
import { 
  Crown, 
  Users, 
  Calendar, 
  Target, 
  Layers, 
  CheckCircle2, 
  XCircle, 
  Flame, 
  Activity, 
  Award, 
  AlertTriangle, 
  ShieldCheck, 
  Plus, 
  Minus, 
  Play, 
  RotateCcw,
  Sparkles,
  TrendingUp,
  Sliders,
  Radio,
  FileCheck
} from 'lucide-react';
import { Division, PlayerProfile } from '../../types/wildwolves';
import { useWildWolvesStore } from '../../store/useWildWolvesStore';
import { courtVoice } from '../../utils/courtVoice';
import PizarraTacticalModule from '../pizarra/PizarraTacticalModule';

// Combine athlete with Ballogy standardized OVR
interface CombineAthlete {
  id: string;
  name: string;
  jersey: number;
  division: Division;
  position: string;
  ovr: number; // 0-99 OVR
  shootingScore: number;
  athleticScore: number;
  biomechanicsScore: number;
  attendancePct: number;
}

const SEED_COMBINE_LEADERBOARD: CombineAthlete[] = [];

export default function CoachMasterHQPortal() {
  const store = useWildWolvesStore();

  // Mapear los atletas reales registrados desde el store / BD al formato de tabla Combine
  const combineLeaderboard: CombineAthlete[] = React.useMemo(() => {
    if (store.players && store.players.length > 0) {
      return store.players.map((p: any, idx: number) => ({
        id: p.id || `ath-${idx}`,
        name: p.name || p.full_name || 'Atleta Lobo',
        jersey: p.jersey || p.jersey_number || idx + 10,
        division: p.division || 'Juvenil',
        position: p.position || 'Escolta',
        ovr: p.ovr || p.shootingScore || 75,
        shootingScore: p.shootingScore || p.shooting_score || 70,
        athleticScore: p.athleticScore || p.athletic_score || 75,
        biomechanicsScore: p.biomechanicsScore || 72,
        attendancePct: p.attendancePct || 90,
      }));
    }
    return [
      {
        id: 'ww-allan-15',
        name: '#15 Allan',
        jersey: 15,
        division: 'Juvenil' as Division,
        position: 'Alero',
        ovr: 88,
        shootingScore: 84,
        athleticScore: 90,
        biomechanicsScore: 86,
        attendancePct: 95,
      },
      {
        id: 'ww-toya-22',
        name: '#22 Toya Fushiguro',
        jersey: 22,
        division: 'Varonil' as Division,
        position: 'Base',
        ovr: 89,
        shootingScore: 87,
        athleticScore: 88,
        biomechanicsScore: 85,
        attendancePct: 92,
      },
      {
        id: 'ww-jesus-29',
        name: '#29 Jesús',
        jersey: 29,
        division: 'Varonil' as Division,
        position: 'Escolta',
        ovr: 84,
        shootingScore: 82,
        athleticScore: 83,
        biomechanicsScore: 80,
        attendancePct: 88,
      },
      {
        id: 'ww-isaac-36',
        name: '#36 Isaac Salinas',
        jersey: 36,
        division: 'Juvenil' as Division,
        position: 'Ala-Pívot',
        ovr: 85,
        shootingScore: 80,
        athleticScore: 86,
        biomechanicsScore: 82,
        attendancePct: 90,
      }
    ];
  }, [store.players]);

  // 1. COMBINE OVR LEADERBOARD
  const [selectedDivision, setSelectedDivision] = useState<Division | 'Todas'>('Todas');
  const filteredLeaderboard = selectedDivision === 'Todas'
    ? combineLeaderboard
    : combineLeaderboard.filter(a => a.division === selectedDivision);

  // 2. 1-TAP MASS ATTENDANCE PARA CARMEN SERDÁN
  const [attendanceDate, setAttendanceDate] = useState('2026-11-21');
  const [attendanceList, setAttendanceList] = useState<Record<string, 'presente' | 'falta' | 'justificada'>>({});
  const [attendanceSaved, setAttendanceSaved] = useState(false);

  const handleMarkAllPresent = () => {
    const allPresent: Record<string, 'presente' | 'falta' | 'justificada'> = {};
    combineLeaderboard.forEach(a => {
      allPresent[a.id] = 'presente';
    });
    setAttendanceList(allPresent);
    courtVoice.playMakeChime();
    courtVoice.speak('Todos los atletas marcados como presentes en Carmen Serdán');
  };

  const toggleAttendanceStatus = (id: string) => {
    setAttendanceList(prev => {
      const current = prev[id] || 'presente';
      const next = current === 'presente' ? 'falta' : current === 'falta' ? 'justificada' : 'presente';
      return { ...prev, [id]: next };
    });
  };

  const handleSaveAttendance = () => {
    setAttendanceSaved(true);
    courtVoice.playMakeChime();
    courtVoice.speak('Asistencia de duela guardada correctamente');
    setTimeout(() => setAttendanceSaved(false), 3000);
  };

  // 3. LIVE STATASTIC SCRIMMAGE TICKER (+1/+2/+3, REB, AST, +/-)
  const defaultPlayerId = combineLeaderboard[0]?.id || 'ww-default';
  const [tickerPlayerId, setTickerPlayerId] = useState<string>(defaultPlayerId);
  const [tickerHomeScore, setTickerHomeScore] = useState(38);
  const [tickerAwayScore, setTickerAwayScore] = useState(34);
  const [playerScrimmageStats, setPlayerScrimmageStats] = useState<Record<string, {
    pts: number;
    reb: number;
    ast: number;
    plusMinus: number;
  }>>({
    'ww-allan-15': { pts: 14, reb: 3, ast: 6, plusMinus: +8 },
    'ww-toya-22': { pts: 18, reb: 4, ast: 2, plusMinus: +6 },
    'ww-jesus-29': { pts: 6, reb: 7, ast: 1, plusMinus: -2 },
  });

  const activeTickerPlayer = playerScrimmageStats[tickerPlayerId] || { pts: 0, reb: 0, ast: 0, plusMinus: 0 };
  const activeTickerAthlete = combineLeaderboard.find(a => a.id === tickerPlayerId) || combineLeaderboard[0] || {
    id: 'ww-guest',
    name: 'Atleta Lobo',
    jersey: 0,
    division: 'Juvenil' as Division,
    position: 'Base',
    ovr: 80,
    shootingScore: 80,
    athleticScore: 80,
    biomechanicsScore: 80,
    attendancePct: 100,
  };

  const handleAddStat = (type: 'pts1' | 'pts2' | 'pts3' | 'reb' | 'ast') => {
    setPlayerScrimmageStats(prev => {
      const current = prev[tickerPlayerId] || { pts: 0, reb: 0, ast: 0, plusMinus: 0 };
      const ptsDelta = type === 'pts1' ? 1 : type === 'pts2' ? 2 : type === 'pts3' ? 3 : 0;
      const rebDelta = type === 'reb' ? 1 : 0;
      const astDelta = type === 'ast' ? 1 : 0;

      if (ptsDelta > 0) {
        setTickerHomeScore(s => s + ptsDelta);
      }

      courtVoice.playMakeChime();

      return {
        ...prev,
        [tickerPlayerId]: {
          ...current,
          pts: current.pts + ptsDelta,
          reb: current.reb + rebDelta,
          ast: current.ast + astDelta,
          plusMinus: current.plusMinus + (ptsDelta > 0 ? ptsDelta : 0),
        },
      };
    });
  };

  // 4. TEAM-WIDE AI WEAKNESS HEATMAP
  const teamHeatmapZones = [
    { name: 'Aro Restringido', pct: 68, status: 'fuerte' },
    { name: 'Pintura Poste', pct: 54, status: 'favorable' },
    { name: 'Codo Izquierdo', pct: 46, status: 'regular' },
    { name: 'Codo Derecho', pct: 49, status: 'regular' },
    { name: 'Tiro Libre', pct: 72, status: 'fuerte' },
    { name: 'Triple Esquina Izq', pct: 28, status: 'vulnerable' },
    { name: 'Triple Top Key', pct: 36, status: 'regular' },
    { name: 'Triple Esquina Der', pct: 41, status: 'favorable' },
  ];

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* HEADER MASTER BUNKER HQ */}
      <div className="p-3 bg-gradient-to-r from-emerald-950/40 via-[#18181f] to-[#121215] border border-emerald-500/40 rounded-2xl flex items-center justify-between shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-[#d1fe17] text-black font-black flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase text-white tracking-tight flex items-center gap-1.5">
              Master Bunker HQ • Coach Ricardo
            </h2>
            <p className="text-[10px] text-zinc-400 font-mono">
              Comando Central // Deportivo Carmen Serdán
            </p>
          </div>
        </div>

        <span className="text-[8px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black border border-emerald-500/40">
          HEAD COACH
        </span>
      </div>

      {/* 1. BALLOGY STANDARDIZED COMBINE OVR LEADERBOARD */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#d1fe17]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Combine OVR Leaderboard (Estilo Ballogy)
            </h3>
          </div>
          
          {/* Selector de División */}
          <div className="flex rounded-lg bg-[#09090b] p-0.5 border border-[#27272a]">
            {(['Todas', 'Juvenil', 'Varonil', 'Femenil'] as (Division | 'Todas')[]).map((div) => (
              <button
                key={div}
                onClick={() => setSelectedDivision(div)}
                type="button"
                className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold transition ${
                  selectedDivision === div
                    ? 'bg-[#d1fe17] text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {div}
              </button>
            ))}
          </div>
        </div>

        {/* Tabla Leaderboard de Atletas */}
        <div className="space-y-1.5">
          {filteredLeaderboard.map((athlete, idx) => {
            const isTop3 = idx < 3;
            const medalColor = idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-zinc-300' : 'text-amber-600';

            return (
              <div
                key={athlete.id}
                className="p-2.5 rounded-xl bg-[#09090b] border border-[#27272a] hover:border-zinc-600 transition flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-6 h-6 rounded-lg bg-[#18181b] border border-[#27272a] flex items-center justify-center font-mono text-xs font-black shrink-0 ${
                    isTop3 ? medalColor : 'text-zinc-500'
                  }`}>
                    #{idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white truncate">{athlete.name}</span>
                      <span className="text-[9px] font-mono text-zinc-400 shrink-0">#{athlete.jersey}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[9px] font-mono text-zinc-500">
                      <span>{athlete.position}</span>
                      <span>•</span>
                      <span>{athlete.division}</span>
                      <span>•</span>
                      <span className="text-emerald-400">{athlete.attendancePct}% Asist</span>
                    </div>
                  </div>
                </div>

                {/* Badge OVR Grande Estilo Ballogy */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="text-[8px] font-mono text-zinc-400 uppercase block">Combine</span>
                    <span className="text-[9px] font-mono text-[#d1fe17]">SHT:{athlete.shootingScore}</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-zinc-800 to-black border-2 border-[#d1fe17] flex flex-col items-center justify-center shadow-[0_0_10px_rgba(209,254,23,0.2)]">
                    <span className="text-xs font-black font-mono text-white leading-none">
                      {athlete.ovr}
                    </span>
                    <span className="text-[7px] font-mono text-[#d1fe17] font-bold leading-none mt-0.5">
                      OVR
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. 1-TAP MASS ATTENDANCE PARA CARMEN SERDÁN */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Pase de Lista Masivo 1-Tap
            </h3>
          </div>
          <span className="text-[9px] font-mono text-emerald-400 font-bold">
            Carmen Serdán Duela #1
          </span>
        </div>

        {/* Acciones Rápidas */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <button
            onClick={handleMarkAllPresent}
            type="button"
            className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-black border border-emerald-500/40 text-xs font-black font-mono flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>1-Tap Todos Presentes</span>
          </button>

          <button
            onClick={handleSaveAttendance}
            type="button"
            className="py-1.5 px-3 rounded-xl bg-[#d1fe17] text-black font-black text-xs font-mono flex items-center justify-center gap-1 shadow-md shadow-lime-400/20 hover:brightness-110 active:scale-95 transition"
          >
            <FileCheck className="w-3.5 h-3.5" />
            <span>{attendanceSaved ? '¡Guardado!' : 'Guardar'}</span>
          </button>
        </div>

        {/* Lista de Atletas para check individual */}
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-none">
          {combineLeaderboard.map((athlete) => {
            const status = attendanceList[athlete.id] || 'presente';

            return (
              <div
                key={athlete.id}
                className="p-2 rounded-xl bg-[#09090b] border border-[#27272a] flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-white">#{athlete.jersey}</span>
                  <span className="truncate text-zinc-300">{athlete.name}</span>
                </div>

                <button
                  onClick={() => toggleAttendanceStatus(athlete.id)}
                  type="button"
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-bold border transition ${
                    status === 'presente'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : status === 'falta'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {status === 'presente' ? '✓ PRESENTE' : status === 'falta' ? '✗ FALTA' : '⚠ JUSTIFICADA'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. LIVE STATASTIC SCRIMMAGE TICKER (+1/+2/+3, REB, AST, +/-) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Statastic Scrimmage Ticker en Vivo
            </h3>
          </div>
          <span className="text-[10px] font-mono font-bold text-white">
            Lobos <strong className="text-[#d1fe17]">{tickerHomeScore}</strong> - <strong className="text-rose-400">{tickerAwayScore}</strong> Rival
          </span>
        </div>

        {/* Selector de jugador activo en duela */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
          {combineLeaderboard.slice(0, 4).map((ath) => (
            <button
              key={ath.id}
              onClick={() => setTickerPlayerId(ath.id)}
              type="button"
              className={`px-2.5 py-1 rounded-xl text-xs font-mono font-bold whitespace-nowrap transition border shrink-0 ${
                tickerPlayerId === ath.id
                  ? 'bg-[#1e1e24] text-[#d1fe17] border-[#d1fe17]'
                  : 'bg-[#09090b] text-zinc-400 border-[#27272a] hover:text-white'
              }`}
            >
              #{ath.jersey} {ath.name ? ath.name.split(' ')[0] : 'Atleta'}
            </button>
          ))}
        </div>

        {/* Ficha rápida del atleta seleccionado y botones ticker */}
        <div className="mt-2 p-2.5 bg-[#09090b] rounded-xl border border-[#27272a]">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-xs font-bold text-white">
                #{activeTickerAthlete?.jersey ?? 0} {activeTickerAthlete?.name ?? 'Atleta'}
              </span>
              <div className="flex items-center gap-2 text-[9px] font-mono text-zinc-400 mt-0.5">
                <span>PTS: <strong className="text-white">{activeTickerPlayer.pts}</strong></span>
                <span>REB: <strong className="text-white">{activeTickerPlayer.reb}</strong></span>
                <span>AST: <strong className="text-white">{activeTickerPlayer.ast}</strong></span>
                <span>+/-: <strong className={activeTickerPlayer.plusMinus >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {activeTickerPlayer.plusMinus >= 0 ? `+${activeTickerPlayer.plusMinus}` : activeTickerPlayer.plusMinus}
                </strong></span>
              </div>
            </div>

            <button
              onClick={() => {
                setTickerHomeScore(38);
                setTickerAwayScore(34);
              }}
              type="button"
              className="p-1 rounded bg-[#18181b] text-zinc-400 hover:text-white border border-[#27272a]"
              title="Reset score"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {/* Botones de acción rápida en duela */}
          <div className="grid grid-cols-5 gap-1.5">
            <button
              onClick={() => handleAddStat('pts1')}
              type="button"
              className="py-1.5 rounded-lg bg-[#18181b] hover:bg-[#d1fe17] hover:text-black text-xs font-bold font-mono transition border border-[#27272a]"
            >
              +1
            </button>
            <button
              onClick={() => handleAddStat('pts2')}
              type="button"
              className="py-1.5 rounded-lg bg-[#18181b] hover:bg-[#d1fe17] hover:text-black text-xs font-bold font-mono transition border border-[#27272a]"
            >
              +2
            </button>
            <button
              onClick={() => handleAddStat('pts3')}
              type="button"
              className="py-1.5 rounded-lg bg-[#d1fe17]/20 text-[#d1fe17] hover:bg-[#d1fe17] hover:text-black text-xs font-bold font-mono transition border border-[#d1fe17]/40"
            >
              +3
            </button>
            <button
              onClick={() => handleAddStat('reb')}
              type="button"
              className="py-1.5 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500 hover:text-black text-xs font-bold font-mono transition border border-sky-500/40"
            >
              REB
            </button>
            <button
              onClick={() => handleAddStat('ast')}
              type="button"
              className="py-1.5 rounded-lg bg-purple-500/20 text-purple-300 hover:bg-purple-500 hover:text-black text-xs font-bold font-mono transition border border-purple-500/40"
            >
              AST
            </button>
          </div>
        </div>
      </div>

      {/* 4. TEAM-WIDE AI WEAKNESS HEATMAP */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Mapa de Calor de Debilidades Colectivas
            </h3>
          </div>
          <span className="text-[9px] font-mono text-amber-400">Diagnóstico IA</span>
        </div>

        {/* Alerta de debilidad táctica */}
        <div className="p-2.5 bg-rose-950/20 border border-rose-500/30 rounded-xl mb-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300 mb-1">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>Alerta Táctica: Triple Esquina Izquierda (28% colectivo)</span>
          </div>
          <p className="text-[10px] text-zinc-300 leading-relaxed">
            El 72% de los triples fallados del equipo en situaciones de transición provienen de la esquina izquierda. Se recomienda priorizar en el entrenamiento de Carmen Serdán el drill de <strong>Pase de Escape y Tiro Esquina</strong>.
          </p>
        </div>

        {/* Resumen de Zonas Colectivas */}
        <div className="grid grid-cols-2 gap-1.5">
          {teamHeatmapZones.map((zone, i) => (
            <div
              key={i}
              className="p-1.5 rounded-lg bg-[#09090b] border border-[#27272a] flex items-center justify-between text-[10px] font-mono"
            >
              <span className="text-zinc-300 truncate">{zone.name}</span>
              <span className={`font-bold ${
                zone.status === 'vulnerable' ? 'text-rose-400' : zone.status === 'fuerte' ? 'text-emerald-400' : 'text-amber-400'
              }`}>
                {zone.pct}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 5. DRAG-AND-DROP ANIMATED TACTICAL PLAYBOOK */}
      <div className="pt-2">
        <PizarraTacticalModule />
      </div>
    </div>
  );
}
