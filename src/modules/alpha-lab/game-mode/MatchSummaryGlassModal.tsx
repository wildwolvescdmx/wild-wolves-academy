'use client';

import React, { useState } from 'react';
import { 
  X, 
  Trophy, 
  Share2, 
  Film, 
  Calendar, 
  Users, 
  ArrowLeft, 
  Play, 
  CheckCircle2,
  Download
} from 'lucide-react';
import { MatchSessionState, PlayerBoxScoreStats, GamePlayLog } from './types';

interface MatchSummaryGlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchState: MatchSessionState;
  boxScore: PlayerBoxScoreStats[];
  onPlayClip?: (play: GamePlayLog) => void;
}

export const MatchSummaryGlassModal: React.FC<MatchSummaryGlassModalProps> = ({
  isOpen,
  onClose,
  matchState,
  boxScore,
  onPlayClip,
}) => {
  const [activeTab, setActiveTab] = useState<'boxscore' | 'plays'>('boxscore');

  if (!isOpen) return null;

  const isWin = matchState.wildWolvesScore >= matchState.opponentScore;

  // Format WhatsApp match summary in Mexican Spanish
  const generateWhatsAppMessage = () => {
    let msg = `🐺 *RESUMEN DE PARTIDO — WILD WOLVES CDMX*\n`;
    msg += `📍 Deportivo Carmen Serdán\n`;
    msg += `🆚 *Wild Wolves ${matchState.wildWolvesScore} - ${matchState.opponentScore} ${matchState.opponentName}*\n`;
    msg += `📅 Categoría: ${matchState.category} | Resultado: ${isWin ? '¡VICTORIA! 🏆' : 'Buen esfuerzo de equipo 🐺'}\n\n`;
    msg += `📊 *ESTADÍSTICAS INDIVIDUALES (BOX SCORE):*\n`;

    boxScore
      .filter((p) => p.points > 0 || p.assists > 0 || p.rebounds > 0)
      .forEach((p) => {
        msg += `• #${p.jerseyNumber} ${p.name}: ${p.points} PTS (${p.fgMakes}/${p.fgAttempts} TC, ${p.threeMakes} 3P), ${p.assists} AST, ${p.rebounds} REB, ${p.steals} ROB\n`;
      });

    msg += `\n⚡ Estadísticas oficiales y video clips sincronizados en Wild Wolves OS:\nhttps://wild-wolves-academy.vercel.app`;
    return encodeURIComponent(msg);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 select-none">
      {/* Dark blur backdrop */}
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity" 
        onClick={onClose} 
      />

      {/* Floating Glassmorphism Container */}
      <div className="relative z-10 w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-[#09090b]/92 backdrop-blur-2xl border border-white/15 shadow-[0_20px_70px_rgba(0,0,0,0.9)] max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">
        
        {/* Header */}
        <div className="p-4 border-b border-white/10 bg-white/[0.02] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase text-white tracking-tight flex items-center gap-1.5">
                Resumen Oficial del Partido
              </h2>
              <span className="text-[10px] text-zinc-400 font-mono">
                Wild Wolves CDMX vs. {matchState.opponentName}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Score Banner */}
        <div className="p-4 bg-gradient-to-r from-[#18181b] via-[#121215] to-[#18181b] border-b border-white/10 flex items-center justify-around text-center">
          <div>
            <span className="text-xs font-mono font-bold text-[#d1fe17] block">
              WILD WOLVES
            </span>
            <span className="text-3xl font-black font-mono text-white tabular-nums">
              {matchState.wildWolvesScore}
            </span>
          </div>

          <div className="text-[10px] font-mono text-zinc-500 uppercase px-3 py-1 rounded-full bg-black/40 border border-white/10">
            {isWin ? '¡VICTORIA!' : 'FINAL'}
          </div>

          <div>
            <span className="text-xs font-mono font-bold text-rose-400 block truncate max-w-[120px]">
              {matchState.opponentName}
            </span>
            <span className="text-3xl font-black font-mono text-zinc-300 tabular-nums">
              {matchState.opponentScore}
            </span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-4 pt-3 flex gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('boxscore')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition ${
              activeTab === 'boxscore'
                ? 'bg-[#d1fe17] text-black shadow'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            Box Score Oficial
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plays')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition ${
              activeTab === 'plays'
                ? 'bg-[#d1fe17] text-black shadow'
                : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            Jugadas & Silbatos ({matchState.plays.length})
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 overflow-y-auto flex-1 font-sans space-y-3">
          {activeTab === 'boxscore' && (
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/40">
              <table className="w-full text-[11px] font-mono text-left">
                <thead className="bg-white/5 text-zinc-400 text-[9px] uppercase border-b border-white/10">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2">Jugador</th>
                    <th className="p-2 text-right text-[#d1fe17]">PTS</th>
                    <th className="p-2 text-right">TC</th>
                    <th className="p-2 text-right">3P</th>
                    <th className="p-2 text-right">AST</th>
                    <th className="p-2 text-right">REB</th>
                    <th className="p-2 text-right">ROB</th>
                    <th className="p-2 text-right text-rose-400">FL</th>
                    <th className="p-2 text-right">eFG%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-zinc-200">
                  {boxScore.map((player) => (
                    <tr key={player.athleteId} className="hover:bg-white/[0.02]">
                      <td className="p-2 font-bold text-zinc-400">#{player.jerseyNumber}</td>
                      <td className="p-2 font-bold text-white truncate max-w-[120px]">{player.name}</td>
                      <td className="p-2 text-right font-black text-[#d1fe17] tabular-nums">{player.points}</td>
                      <td className="p-2 text-right tabular-nums">{player.fgMakes}/{player.fgAttempts}</td>
                      <td className="p-2 text-right tabular-nums">{player.threeMakes}</td>
                      <td className="p-2 text-right tabular-nums">{player.assists}</td>
                      <td className="p-2 text-right tabular-nums">{player.rebounds}</td>
                      <td className="p-2 text-right tabular-nums">{player.steals}</td>
                      <td className={`p-2 text-right tabular-nums font-bold ${player.fouls >= 4 ? 'text-rose-500 font-black' : ''}`}>
                        {player.fouls}
                      </td>
                      <td className="p-2 text-right font-bold tabular-nums text-zinc-300">{player.effectiveFgPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'plays' && (
            <div className="space-y-1.5 max-h-[40vh] overflow-y-auto">
              {matchState.plays.length === 0 ? (
                <p className="text-center text-xs text-zinc-500 font-mono py-6">
                  No hay jugadas registradas en este partido.
                </p>
              ) : (
                matchState.plays.map((play) => (
                  <div
                    key={play.id}
                    onClick={() => onPlayClip && onPlayClip(play)}
                    className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 flex items-center justify-between text-xs cursor-pointer transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-bold shrink-0">
                        {play.quarter} {play.gameClock}
                      </span>
                      <span className="font-bold text-white truncate">
                        {play.isRivalPlay ? `Puntos Rival (${play.notes || 'Anotación'})` : `${play.athleteName ? `#${play.jerseyNumber} ${play.athleteName}` : ''} • ${play.playType}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {play.pointsAdded > 0 && (
                        <span className="text-xs font-mono font-black text-[#d1fe17]">
                          +{play.pointsAdded}
                        </span>
                      )}
                      <Play className="w-3.5 h-3.5 text-zinc-400 hover:text-white" />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2">
          <a
            href={`https://wa.me/?text=${generateWhatsAppMessage()}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-black flex items-center justify-center gap-1.5 transition shadow"
          >
            <Share2 className="w-4 h-4" />
            <span>Enviar por WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
