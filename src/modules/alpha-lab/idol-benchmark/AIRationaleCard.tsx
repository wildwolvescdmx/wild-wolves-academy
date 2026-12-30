'use client';

// ============================================================
// Wild Wolves CDMX — AI Rationale Card
// src/modules/alpha-lab/idol-benchmark/AIRationaleCard.tsx
// ============================================================

import React, { useState } from 'react';
import { Brain, ChevronDown, ChevronUp, Dumbbell, Flame, Zap, Check, X } from 'lucide-react';
import { AdaptiveDrillPlan, DrillRootCause } from '../../../types/wildwolves';
import { AIAdjustmentCard } from '../../../ai/brain/rootCauseEngine';

interface AIRationaleCardProps {
  plan: AdaptiveDrillPlan;
  adjustmentCard: AIAdjustmentCard;
}

const ROOT_CAUSE_META: Record<DrillRootCause, { label: string; color: string; icon: React.ElementType }> = {
  fatigue_decay:    { label: 'Fatiga Acumulada',      color: 'text-orange-400', icon: Flame },
  mechanical_flare: { label: 'Falla Mecánica',        color: 'text-rose-400',   icon: Zap },
  consistency_gap:  { label: 'Inconsistencia',        color: 'text-amber-400',  icon: Brain },
  zone_weakness:    { label: 'Debilidad de Zona',     color: 'text-blue-400',   icon: Dumbbell },
  biomechanics_fault:{ label: 'Falla Biomecánica',    color: 'text-purple-400', icon: Zap },
  mental_block:     { label: 'Bloqueo Mental',        color: 'text-pink-400',   icon: Brain },
};

function DrillIntensityBadge({ intensity }: { intensity: string }) {
  const map: Record<string, string> = {
    recovery:    'bg-teal-500/20   text-teal-400   border-teal-500/30',
    moderate:    'bg-blue-500/20   text-blue-400   border-blue-500/30',
    high:        'bg-orange-500/20 text-orange-400 border-orange-500/30',
    max_effort:  'bg-rose-500/20   text-rose-400   border-rose-500/30',
  };
  const cls = map[intensity] ?? 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30';
  const label: Record<string, string> = {
    recovery: 'Recuperación', moderate: 'Moderada', high: 'Alta', max_effort: 'Máxima',
  };
  return (
    <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full border ${cls}`}>
      {label[intensity] ?? intensity}
    </span>
  );
}

export default function AIRationaleCard({ plan, adjustmentCard }: AIRationaleCardProps) {
  const [expanded, setExpanded] = useState(true);
  const meta = ROOT_CAUSE_META[plan.rootCause] ?? ROOT_CAUSE_META.zone_weakness;
  const MetaIcon = meta.icon;

  return (
    <div className="bg-gradient-to-br from-[#121215] via-[#161618] to-[#121215] border border-amber-500/30 rounded-2xl shadow-xl overflow-hidden">
      {/* Header toggle */}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full p-4 flex items-center justify-between cursor-pointer hover:bg-[#18181d] transition"
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
            <Brain className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-left">
            <span className="text-xs font-black uppercase tracking-wider text-white block">
              Por qué la IA ajustó tu plan hoy
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <MetaIcon className={`w-3 h-3 ${meta.color}`} />
              <span className={`text-[9px] font-mono font-bold ${meta.color}`}>{meta.label}</span>
            </div>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />}
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-[#27272a]/60">
          {/* Reasoning bullets */}
          <div className="bg-[#09090b] rounded-xl p-3 mt-3 space-y-1.5">
            {adjustmentCard.reasoning.map((r, i) => (
              <div key={i} className="flex items-start gap-2 text-[10px] text-zinc-300 font-mono">
                <span className="text-amber-400 mt-0.5 shrink-0">→</span>
                <span>{r}</span>
              </div>
            ))}
          </div>

          {/* AI full rationale */}
          <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3">
            <span className="text-[8px] font-mono text-amber-400 font-bold uppercase block mb-1">Análisis Completo IA</span>
            <p className="text-[10px] text-zinc-300 leading-relaxed">{plan.aiRationale}</p>
          </div>

          {/* Drill changes */}
          {(adjustmentCard.drillsAdded.length > 0 || adjustmentCard.drillsRemoved.length > 0) && (
            <div className="grid grid-cols-2 gap-2">
              {adjustmentCard.drillsAdded.length > 0 && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2.5">
                  <span className="text-[8px] font-mono text-emerald-400 font-bold block mb-1.5">DRILLS AÑADIDOS</span>
                  {adjustmentCard.drillsAdded.map((d, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-[9px] text-emerald-300 font-mono">
                      <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span className="line-clamp-1">{d}</span>
                    </div>
                  ))}
                </div>
              )}
              {adjustmentCard.drillsRemoved.length > 0 && (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-2.5">
                  <span className="text-[8px] font-mono text-rose-400 font-bold block mb-1.5">DRILLS REMOVIDOS</span>
                  {adjustmentCard.drillsRemoved.map((d, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-[9px] text-rose-300 font-mono">
                      <X className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                      <span className="line-clamp-1">{d}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Idol gap context */}
          {adjustmentCard.idolGapContext && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-2.5">
              <span className="text-[8px] font-mono text-purple-400 font-bold block mb-1">CONTEXTO VS. ÍDOLO</span>
              <span className="text-[10px] text-purple-200 font-mono">{adjustmentCard.idolGapContext}</span>
            </div>
          )}

          {/* Weekly volume summary */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-2">
              <span className="text-[8px] font-mono text-zinc-500 block">Sesiones/sem</span>
              <span className="text-sm font-black font-mono text-[#d1fe17]">{plan.weeklyVolume.totalSessions}</span>
            </div>
            <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-2">
              <span className="text-[8px] font-mono text-zinc-500 block">Min totales</span>
              <span className="text-sm font-black font-mono text-[#d1fe17]">{plan.weeklyVolume.totalMinutes}</span>
            </div>
            <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-2">
              <span className="text-[8px] font-mono text-zinc-500 block">Días descanso</span>
              <span className="text-sm font-black font-mono text-amber-400">{plan.weeklyVolume.recoveryDaysRequired}</span>
            </div>
          </div>

          {/* Drill list */}
          <div className="space-y-2">
            <span className="text-[9px] font-mono font-bold uppercase text-zinc-400 block">
              Plan Semanal Pure Sweat Progresivo
            </span>
            {plan.drills.map((drill, idx) => (
              <div key={drill.drillId} className="bg-[#09090b] border border-[#27272a] rounded-xl p-3 flex items-start gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-[#d1fe17]/10 border border-[#d1fe17]/30 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[9px] font-black text-[#d1fe17]">{idx + 1}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-black text-white">{drill.name}</span>
                    <DrillIntensityBadge intensity={drill.intensity} />
                  </div>
                  <span className="text-[9px] text-zinc-400 font-mono block mt-0.5">
                    {drill.durationMinutes} min
                    {drill.sets ? ` · ${drill.sets} series` : ''}
                    {drill.reps ? ` × ${drill.reps} reps` : ''}
                    {` · ${drill.restSeconds}s descanso`}
                  </span>
                  <p className="text-[9px] text-zinc-500 mt-1 leading-relaxed">{drill.description}</p>
                  <div className="mt-1 text-[9px] text-amber-300 font-mono">
                    <span className="text-amber-500">Coach: </span>{drill.coachCue}
                  </div>
                  <div className="mt-0.5 text-[8px] text-zinc-600 font-mono">
                    <span className="text-zinc-500">Progresión: </span>{drill.progressionCriteria}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Plan expiry */}
          {plan.expiresAt && (
            <p className="text-[8px] font-mono text-zinc-600 text-center">
              Plan válido hasta {plan.expiresAt} · Se auto-muta al próximo ciclo de sesiones
            </p>
          )}
        </div>
      )}
    </div>
  );
}
