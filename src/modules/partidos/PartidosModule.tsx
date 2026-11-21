'use client';

import React, { useState } from 'react';
import { 
  Trophy, 
  Flame, 
  Activity, 
  Plus, 
  Minus, 
  CheckCircle2, 
  RefreshCw, 
  Table, 
  Medal, 
  ChevronRight,
  TrendingUp,
  RotateCcw
} from 'lucide-react';
import { 
  Division, 
  MatchLivePlayerStat, 
  MatchSession, 
  PlayerProfile, 
  TournamentTeamStanding 
} from '../../types/wildwolves';

interface PartidosModuleProps {
  players: PlayerProfile[];
  activeDivision: Division | 'Todas';
  standings: TournamentTeamStanding[];
  onSaveMatchStats: (match: MatchSession) => void;
}

export default function PartidosModule({ 
  players, 
  activeDivision, 
  standings, 
  onSaveMatchStats 
}: PartidosModuleProps) {
  // Pestaña Interna: Live Ticker vs Torneo
  const [activeSubTab, setActiveSubTab] = useState<'ticker' | 'torneo'>('ticker');

  // Estado del Partido en Vivo
  const [opponentName, setOpponentName] = useState<string>('Águilas Cuauhtémoc');
  const [matchDivision, setMatchDivision] = useState<Division>(activeDivision === 'Todas' ? 'Varonil' : activeDivision);
  const [quarter, setQuarter] = useState<number>(3);
  const [timeRemaining, setTimeRemaining] = useState<string>('04:32');
  const [wolvesScore, setWolvesScore] = useState<number>(58);
  const [opponentScore, setOpponentScore] = useState<number>(54);

  // Jugadores Convocados en Cancha (5 iniciales / rotación)
  const divisionRoster = players.filter(p => p.division === matchDivision);
  
  // Stats en vivo de cada jugador
  const [liveStats, setLiveStats] = useState<Record<string, MatchLivePlayerStat>>(() => {
    const init: Record<string, MatchLivePlayerStat> = {};
    players.forEach(p => {
      init[p.id] = {
        playerId: p.id,
        points: Math.floor(Math.random() * 8) + 4,
        rebounds: Math.floor(Math.random() * 4) + 1,
        assists: Math.floor(Math.random() * 5),
        steals: Math.floor(Math.random() * 3),
        turnovers: Math.floor(Math.random() * 2),
        plusMinus: Math.floor(Math.random() * 9) - 2,
        fgMade: 3,
        fgAttempted: 6,
        threeMade: 1,
        threeAttempted: 3
      };
    });
    return init;
  });

  // Acciones Rápidas de Stat Tracker
  const adjustPlayerStat = (playerId: string, statType: 'points1' | 'points2' | 'points3' | 'reb' | 'ast' | 'rob' | 'per') => {
    setLiveStats(prev => {
      const current = prev[playerId] || {
        playerId,
        points: 0,
        rebounds: 0,
        assists: 0,
        steals: 0,
        turnovers: 0,
        plusMinus: 0,
        fgMade: 0,
        fgAttempted: 0,
        threeMade: 0,
        threeAttempted: 0
      };

      let ptsAdd = 0;
      let fgMadeAdd = 0;
      let fgAttAdd = 0;
      let threeMadeAdd = 0;
      let threeAttAdd = 0;
      let rebAdd = 0;
      let astAdd = 0;
      let robAdd = 0;
      let perAdd = 0;

      if (statType === 'points1') {
        ptsAdd = 1;
      } else if (statType === 'points2') {
        ptsAdd = 2;
        fgMadeAdd = 1;
        fgAttAdd = 1;
      } else if (statType === 'points3') {
        ptsAdd = 3;
        fgMadeAdd = 1;
        fgAttAdd = 1;
        threeMadeAdd = 1;
        threeAttAdd = 1;
      } else if (statType === 'reb') rebAdd = 1;
      else if (statType === 'ast') astAdd = 1;
      else if (statType === 'rob') robAdd = 1;
      else if (statType === 'per') perAdd = 1;

      if (ptsAdd > 0) {
        setWolvesScore(s => s + ptsAdd);
      }

      return {
        ...prev,
        [playerId]: {
          ...current,
          points: current.points + ptsAdd,
          fgMade: current.fgMade + fgMadeAdd,
          fgAttempted: current.fgAttempted + fgAttAdd,
          threeMade: current.threeMade + threeMadeAdd,
          threeAttempted: current.threeAttempted + threeAttAdd,
          rebounds: current.rebounds + rebAdd,
          assists: current.assists + astAdd,
          steals: current.steals + robAdd,
          turnovers: current.turnovers + perAdd,
          plusMinus: current.plusMinus + ptsAdd
        }
      };
    });
  };

  // Guardar Acta de Partido y Sincronizar a Perfiles de Jugador
  const handleFinalizeMatch = () => {
    const matchObj: MatchSession = {
      id: `match-${Date.now().toString(36)}`,
      opponent: opponentName,
      division: matchDivision,
      date: new Date().toISOString(),
      period: quarter,
      timeRemaining,
      scoreWolves: wolvesScore,
      scoreOpponent: opponentScore,
      playerStats: liveStats,
      isLive: false
    };

    onSaveMatchStats(matchObj);
    alert('¡Acta de partido guardada! Las estadísticas han sido sincronizadas a los perfiles de los jugadores en Club.');
  };

  // Filtrado de Tabla de Posiciones por División
  const filteredStandings = activeDivision === 'Todas'
    ? standings
    : standings.filter(s => s.division === activeDivision);

  // Tabla de Líderes Individuales (PPG, 3P%, etc.)
  const sortedScorers = [...players]
    .filter(p => activeDivision === 'Todas' || p.division === activeDivision)
    .sort((a, b) => b.careerStats.ppg - a.careerStats.ppg)
    .slice(0, 5);

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* 1. SELECTOR LIVE TICKER VS TORNEOS INTERNOS */}
      <div className="bg-[#121215] border border-[#27272a] p-1.5 rounded-2xl flex items-center gap-1">
        <button
          onClick={() => setActiveSubTab('ticker')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 min-h-[44px] ${
            activeSubTab === 'ticker'
              ? 'bg-[#d1fe17] text-black shadow-[0_0_12px_rgba(209,254,23,0.3)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Live Ticker Duela</span>
        </button>

        <button
          onClick={() => setActiveSubTab('torneo')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 min-h-[44px] ${
            activeSubTab === 'torneo'
              ? 'bg-[#d1fe17] text-black shadow-[0_0_12px_rgba(209,254,23,0.3)]'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Torneos & Tabla</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* SUB-VISTA 1: LIVE TICKER COURT-SIDE */}
      {/* ======================================================== */}
      {activeSubTab === 'ticker' && (
        <div className="space-y-4">
          {/* MARCADOR ELECTRÓNICO EN VIVO */}
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-5 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-[#27272a] text-xs font-mono">
              <span className="flex items-center gap-1.5 text-rose-400 font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                EN VIVO • CUARTO {quarter}
              </span>
              <span className="text-zinc-400 tabular-nums font-bold">
                TIEMPO: {timeRemaining}
              </span>
              <span className="text-zinc-400">
                {matchDivision}
              </span>
            </div>

            {/* Equipos y Marcador Gigante */}
            <div className="py-4 grid grid-cols-5 items-center text-center">
              <div className="col-span-2 text-left">
                <span className="text-xs font-black uppercase text-[#d1fe17] block tracking-wide">
                  WILD WOLVES
                </span>
                <span className="text-4xl sm:text-5xl font-black text-white font-mono tabular-nums">
                  {wolvesScore}
                </span>
                <span className="text-[10px] text-zinc-400 block font-mono">Local (CDMX)</span>
              </div>

              <div className="col-span-1 text-center font-mono text-zinc-600 text-sm font-bold">
                VS
              </div>

              <div className="col-span-2 text-right">
                <span className="text-xs font-black uppercase text-zinc-300 block tracking-wide truncate">
                  {opponentName}
                </span>
                <div className="flex items-baseline justify-end gap-1">
                  <span className="text-4xl sm:text-5xl font-black text-zinc-200 font-mono tabular-nums">
                    {opponentScore}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <button 
                      onClick={() => setOpponentScore(s => s + 1)}
                      className="text-[10px] bg-[#27272a] px-1 rounded text-zinc-300 hover:text-white"
                    >
                      +1
                    </button>
                    <button 
                      onClick={() => setOpponentScore(s => Math.max(0, s - 1))}
                      className="text-[10px] bg-[#27272a] px-1 rounded text-zinc-300 hover:text-white"
                    >
                      -1
                    </button>
                  </div>
                </div>
                <span className="text-[10px] text-zinc-400 block font-mono">Visitante</span>
              </div>
            </div>

            {/* Ajustes de Marcador Cuarto */}
            <div className="flex items-center justify-between pt-2 border-t border-[#27272a] text-xs font-mono">
              <button
                onClick={() => setQuarter(q => (q >= 4 ? 1 : q + 1))}
                className="text-zinc-400 hover:text-white"
              >
                Cambiar Cuarto (Q{quarter})
              </button>
              <button
                onClick={handleFinalizeMatch}
                className="bg-[#d1fe17]/20 border border-[#d1fe17]/40 text-[#d1fe17] px-3 py-1 rounded-xl font-bold"
              >
                Finalizar y Guardar Acta
              </button>
            </div>
          </div>

          {/* LISTA DE JUGADORES EN DUELA CON BOTONES DE STAT RÁPIDO */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400 px-1">
              <span>ESTADÍSTICAS RÁPIDAS EN DUELA</span>
              <span>+/- EFICIENCIA</span>
            </div>

            {divisionRoster.map(player => {
              const stat = liveStats[player.id] || {
                playerId: player.id,
                points: 0,
                rebounds: 0,
                assists: 0,
                steals: 0,
                turnovers: 0,
                plusMinus: 0,
                fgMade: 0,
                fgAttempted: 0,
                threeMade: 0,
                threeAttempted: 0
              };

              return (
                <div 
                  key={player.id}
                  className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-[#27272a] text-[#d1fe17] font-black font-mono text-xs flex items-center justify-center">
                        #{player.jerseyNumber}
                      </span>
                      <span className="text-xs font-bold text-white">
                        {player.name}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {player.position}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-white font-bold tabular-nums">
                        {stat.points} PTS
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                        stat.plusMinus >= 0 ? 'bg-[#d1fe17]/20 text-[#d1fe17]' : 'bg-rose-500/20 text-rose-400'
                      }`}>
                        {stat.plusMinus >= 0 ? `+${stat.plusMinus}` : stat.plusMinus}
                      </span>
                    </div>
                  </div>

                  {/* Resumen de Línea Estadística */}
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 bg-[#09090b] px-2.5 py-1 rounded-xl">
                    <span>REB: <strong className="text-white">{stat.rebounds}</strong></span>
                    <span>AST: <strong className="text-white">{stat.assists}</strong></span>
                    <span>ROB: <strong className="text-white">{stat.steals}</strong></span>
                    <span>PER: <strong className="text-rose-400">{stat.turnovers}</strong></span>
                    <span>TC: <strong className="text-white">{stat.fgMade}/{stat.fgAttempted}</strong></span>
                  </div>

                  {/* Botones de Acción de 1-Tap */}
                  <div className="grid grid-cols-7 gap-1">
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'points1')}
                      className="py-1.5 bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] rounded-lg text-xs font-mono font-bold text-white transition active:scale-95"
                    >
                      +1
                    </button>
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'points2')}
                      className="py-1.5 bg-[#d1fe17]/10 hover:bg-[#d1fe17]/20 border border-[#d1fe17]/30 rounded-lg text-xs font-mono font-black text-[#d1fe17] transition active:scale-95"
                    >
                      +2
                    </button>
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'points3')}
                      className="py-1.5 bg-[#d1fe17] hover:bg-[#bcf00e] text-black rounded-lg text-xs font-mono font-black transition active:scale-95"
                    >
                      +3
                    </button>
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'reb')}
                      className="py-1.5 bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] rounded-lg text-[10px] font-mono text-zinc-300 transition active:scale-95"
                    >
                      REB
                    </button>
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'ast')}
                      className="py-1.5 bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] rounded-lg text-[10px] font-mono text-zinc-300 transition active:scale-95"
                    >
                      AST
                    </button>
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'rob')}
                      className="py-1.5 bg-[#18181b] hover:bg-[#27272a] border border-[#27272a] rounded-lg text-[10px] font-mono text-zinc-300 transition active:scale-95"
                    >
                      ROB
                    </button>
                    <button
                      onClick={() => adjustPlayerStat(player.id, 'per')}
                      className="py-1.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg text-[10px] font-mono text-rose-300 transition active:scale-95"
                    >
                      PER
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-VISTA 2: TORNEOS INTERNOS & TABLA DE POSICIONES */}
      {/* ======================================================== */}
      {activeSubTab === 'torneo' && (
        <div className="space-y-4">
          {/* TABLA DE POSICIONES OFICIAL */}
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#27272a]">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#d1fe17]" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Torneo CDMX Apertura // {activeDivision}
                </h4>
              </div>
              <span className="text-[10px] font-mono text-zinc-500">
                FIBA Standings
              </span>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="border-b border-[#27272a] text-zinc-500 text-[10px]">
                    <th className="py-2 pl-1">POS</th>
                    <th className="py-2">EQUIPO</th>
                    <th className="py-2 text-center">JJ</th>
                    <th className="py-2 text-center">JG</th>
                    <th className="py-2 text-center">JP</th>
                    <th className="py-2 text-center">DIF</th>
                    <th className="py-2 text-right pr-1 font-bold text-white">PTS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272a]">
                  {filteredStandings.map((team, idx) => {
                    const isWolves = team.teamName.includes('Lobos') || team.teamName.includes('Lobas') || team.teamName.includes('Lobitos');

                    return (
                      <tr 
                        key={team.teamId}
                        className={`${isWolves ? 'bg-[#d1fe17]/5 text-white font-bold' : 'text-zinc-300'}`}
                      >
                        <td className="py-2.5 pl-1 font-bold text-zinc-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5">
                          <span className={isWolves ? 'text-[#d1fe17] font-extrabold' : ''}>
                            {team.teamName}
                          </span>
                        </td>
                        <td className="py-2.5 text-center text-zinc-400">{team.jj}</td>
                        <td className="py-2.5 text-center text-emerald-400 font-bold">{team.jg}</td>
                        <td className="py-2.5 text-center text-rose-400">{team.jp}</td>
                        <td className="py-2.5 text-center tabular-nums">
                          {team.dif > 0 ? `+${team.dif}` : team.dif}
                        </td>
                        <td className="py-2.5 text-right pr-1 font-extrabold text-[#d1fe17] tabular-nums">
                          {team.pts}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* LÍDERES INDIVIDUALES DE ANOTACIÓN */}
          <div className="bg-[#121215] border border-[#27272a] rounded-3xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#27272a]">
              <span className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Medal className="w-4 h-4 text-amber-400" />
                Líderes de Anotación (PPG)
              </span>
              <span className="text-[10px] font-mono text-zinc-500">Top 5</span>
            </div>

            <div className="space-y-2">
              {sortedScorers.map((player, idx) => (
                <div 
                  key={player.id}
                  className="flex items-center justify-between p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center font-mono font-bold text-[10px] ${
                      idx === 0 ? 'bg-amber-400 text-black' : 'bg-[#27272a] text-zinc-400'
                    }`}>
                      {idx + 1}
                    </span>
                    <div>
                      <span className="font-bold text-white block leading-none">
                        {player.name}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        #{player.jerseyNumber} • {player.division}
                      </span>
                    </div>
                  </div>

                  <div className="text-right font-mono">
                    <span className="font-extrabold text-[#d1fe17] text-sm tabular-nums">
                      {player.careerStats.ppg}
                    </span>
                    <span className="text-[9px] text-zinc-500 block">PPG</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
