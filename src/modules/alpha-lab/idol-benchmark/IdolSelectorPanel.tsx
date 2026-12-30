'use client';

// ============================================================
// Wild Wolves CDMX — Idol Selector Panel
// src/modules/alpha-lab/idol-benchmark/IdolSelectorPanel.tsx
// ============================================================

import React from 'react';
import { Star, User } from 'lucide-react';
import { IdolId, Position } from '../../../types/wildwolves';
import { IDOL_ROSTER, getIdolsForPosition } from '../../../ai/brain/idolBenchmarkData';

interface IdolSelectorPanelProps {
  position: Position;
  selectedIdolId: IdolId | null;
  onSelectIdol: (id: IdolId) => void;
}

const POSITION_LABEL: Record<string, string> = {
  Base: 'Base (PG)',
  Escolta: 'Escolta (SG)',
  Alero: 'Alero (SF)',
  'Ala-Pívot': 'Ala-Pívot (PF)',
  Pívot: 'Pívot (C)',
};

export default function IdolSelectorPanel({
  position,
  selectedIdolId,
  onSelectIdol,
}: IdolSelectorPanelProps) {
  const idolIds = getIdolsForPosition(position);

  return (
    <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-4 shadow-xl">
      <div className="flex items-center gap-2 mb-3">
        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-white block">
            Elige tu Ídolo NBA/FIBA
          </span>
          <span className="text-[9px] font-mono text-zinc-400">
            Posición detectada: {POSITION_LABEL[position] ?? position}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {idolIds.map(idolId => {
          const idol = IDOL_ROSTER[idolId];
          const isSelected = selectedIdolId === idolId;
          return (
            <button
              key={idolId}
              onClick={() => onSelectIdol(idolId)}
              className={`relative p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#d1fe17] bg-[#d1fe17]/10 shadow-lg shadow-lime-950/40'
                  : 'border-[#27272a] bg-[#09090b] hover:border-zinc-600'
              }`}
            >
              {/* Avatar placeholder */}
              <div className={`w-10 h-10 rounded-xl mb-2 flex items-center justify-center text-xl font-black ${
                isSelected ? 'bg-[#d1fe17]/20 text-[#d1fe17]' : 'bg-zinc-800 text-zinc-400'
              }`}>
                <User className="w-5 h-5" />
              </div>

              <span className={`text-xs font-black block leading-tight ${isSelected ? 'text-[#d1fe17]' : 'text-white'}`}>
                {idol.name}
              </span>
              <span className="text-[9px] font-mono text-zinc-400 mt-0.5 block">
                TC {idol.careerPct.fg}% · 3PT {idol.careerPct.threePt}% · TL {idol.careerPct.ft}%
              </span>
              <p className="text-[9px] text-zinc-500 mt-1 leading-relaxed line-clamp-2">
                {idol.description}
              </p>

              {isSelected && (
                <span className="absolute top-2 right-2 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-[#d1fe17] text-black">
                  ACTIVO
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selectedIdolId && (
        <div className="mt-3 pt-2.5 border-t border-[#27272a]/60">
          <span className="text-[9px] font-mono text-zinc-500 block text-center">
            Comparando tu telemetría vs {IDOL_ROSTER[selectedIdolId].name} · División ajustada
          </span>
        </div>
      )}
    </div>
  );
}
