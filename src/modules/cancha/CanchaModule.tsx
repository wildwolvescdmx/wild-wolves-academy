'use client';

import React from 'react';
import { Camera, Sparkles, ArrowRight } from 'lucide-react';
import { PlayerProfile, ShootingSession } from '../../types/wildwolves';

interface CanchaModuleProps {
  players: PlayerProfile[];
  onRecordSession?: (session: Omit<ShootingSession, 'id'>) => void;
  onOpenPlayerProfile?: (player: PlayerProfile) => void;
  onNavigateToCamera?: () => void;
}

export default function CanchaModule({ players, onNavigateToCamera }: CanchaModuleProps) {
  return (
    <div className="space-y-4">
      {/* Redirection banner to single unified Camera Engine */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#121215] to-[#18181b] border border-[#27272a] shadow-xl text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#d1fe17]/10 border border-[#d1fe17]/40 flex items-center justify-center mx-auto text-[#d1fe17]">
          <Camera className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-base font-black text-white uppercase tracking-tight">
            Motor de Visión IA Unificado
          </h2>
          <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
            El análisis de tiro, salto vertical y partido se concentra exclusivamente en el estudio unificado de alta velocidad a 30 FPS.
          </p>
        </div>
        <button
          onClick={onNavigateToCamera}
          className="w-full py-3 px-4 rounded-xl bg-[#d1fe17] text-black font-black text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(209,254,23,0.3)] hover:scale-[1.02] active:scale-95 transition"
        >
          <Sparkles className="w-4 h-4 text-black" />
          <span>Abrir Estudio Cámara IA Pro</span>
          <ArrowRight className="w-4 h-4 text-black" />
        </button>
      </div>

      {/* Roster overview status */}
      <div className="p-4 rounded-2xl bg-[#121215] border border-[#27272a]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-300 font-mono uppercase">Atletas en Duela</span>
          <span className="text-xs font-bold text-[#d1fe17] font-mono">{players.length} Registrados</span>
        </div>
        {players.length === 0 ? (
          <div className="mt-4 p-4 rounded-xl border border-dashed border-zinc-700 text-center">
            <p className="text-xs text-zinc-400">No hay atletas registrados aún en esta sesión.</p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-zinc-800">
            {players.map(p => (
              <div key={p.id} className="py-2 flex items-center justify-between text-xs">
                <span className="font-bold text-white">#{p.jerseyNumber} {p.name}</span>
                <span className="text-zinc-400 font-mono">{p.position} • {p.division}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
