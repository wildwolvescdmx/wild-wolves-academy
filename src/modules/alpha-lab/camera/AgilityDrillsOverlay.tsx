'use client';

import React from 'react';
import { AgilityDrillSession } from '@/ai/vision/types';
import { Zap, Timer, Flame, Award } from 'lucide-react';

interface AgilityDrillsOverlayProps {
  session: AgilityDrillSession;
  onStop: () => void;
}

export const AgilityDrillsOverlay: React.FC<AgilityDrillsOverlayProps> = ({
  session,
  onStop,
}) => {
  if (!session.isActive && session.targetCount === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden select-none">
      {/* Top HUD: Score & Reaction Speed */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 backdrop-blur-md bg-black/85 border border-[#d1fe17]/50 px-3 py-1.5 rounded-xl shadow-xl">
          <Zap className="w-4 h-4 text-[#d1fe17] animate-pulse" />
          <div className="flex flex-col">
            <span className="text-[8px] font-mono uppercase text-zinc-400">Puntos Agilidad</span>
            <span className="text-sm font-black font-mono text-[#d1fe17] tabular-nums">
              {session.score} PTS
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {session.currentStreak > 1 && (
            <div className="backdrop-blur-md bg-amber-500/20 border border-amber-500/50 px-2.5 py-1 rounded-xl flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[10px] font-mono font-black text-amber-300">
                x{session.currentStreak}
              </span>
            </div>
          )}

          <div className="backdrop-blur-md bg-black/85 border border-[#27272a] px-2.5 py-1 rounded-xl flex items-center gap-1.5 text-right">
            <Timer className="w-3.5 h-3.5 text-blue-400" />
            <div className="flex flex-col">
              <span className="text-[8px] font-mono uppercase text-zinc-400">Objetivo</span>
              <span className="text-[10px] font-mono font-bold text-white tabular-nums">
                {session.hitCount}/{session.maxTargets}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Virtual Interactive Targets in Viewport */}
      {session.targets.map((target) => {
        const isTouched = target.state === 'touched';
        const isExpired = target.state === 'expired';

        if (isExpired) return null;

        return (
          <div
            key={target.id}
            style={{
              top: `${(target.y * 100).toFixed(1)}%`,
              left: `${(target.x * 100).toFixed(1)}%`,
              width: `${(target.radius * 2 * 100).toFixed(1)}%`,
              aspectRatio: '1/1',
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-all duration-300 ${
              isTouched
                ? 'scale-125 bg-emerald-500/40 border-4 border-emerald-400 shadow-[0_0_30px_#10b981]'
                : 'bg-[#d1fe17]/25 border-3 border-dashed border-[#d1fe17] shadow-[0_0_25px_#d1fe17] animate-pulse'
            }`}
          >
            {isTouched ? (
              <div className="text-center">
                <span className="text-xs font-mono font-black text-white drop-shadow-md block">
                  {target.touchReactionTimeMs} ms
                </span>
                <span className="text-[8px] font-mono font-bold text-emerald-300 uppercase">
                  ¡Tocado!
                </span>
              </div>
            ) : (
              <div className="w-4 h-4 rounded-full bg-[#d1fe17] shadow-[0_0_10px_#d1fe17] animate-ping" />
            )}
          </div>
        );
      })}

      {/* Bottom Result Notification if finished */}
      {!session.isActive && session.targetCount >= session.maxTargets && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#121215] border border-[#d1fe17] p-4 rounded-2xl max-w-xs text-center space-y-3 shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-[#d1fe17]/20 border border-[#d1fe17] flex items-center justify-center mx-auto text-[#d1fe17]">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white uppercase">
                ¡Drill de Agilidad Finalizado!
              </h3>
              <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                Velocidad de reacción HomeCourt en duela
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-[#09090b] p-2 rounded-xl border border-[#27272a]">
                <span className="text-[8px] font-mono text-zinc-500 uppercase block">Puntaje</span>
                <span className="text-base font-black font-mono text-[#d1fe17]">{session.score}</span>
              </div>
              <div className="bg-[#09090b] p-2 rounded-xl border border-[#27272a]">
                <span className="text-[8px] font-mono text-zinc-500 uppercase block">Promedio</span>
                <span className="text-base font-black font-mono text-emerald-400">
                  {session.averageReactionTimeMs} ms
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
