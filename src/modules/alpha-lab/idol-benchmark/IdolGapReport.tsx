'use client';

// ============================================================
// Wild Wolves CDMX — Idol Gap Report Card
// src/modules/alpha-lab/idol-benchmark/IdolGapReport.tsx
// ============================================================

import React from 'react';
import { TrendingUp, TrendingDown, Minus, Trophy } from 'lucide-react';
import { IdolComparisonResult } from '../../../ai/brain/idolComparisonEngine';

interface IdolGapReportProps {
  comparison: IdolComparisonResult;
}

function GapBar({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const color = pct >= 70 ? '#d1fe17' : pct >= 45 ? '#f59e0b' : '#f43f5e';
  return (
    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

function GapArrow({ gap }: { gap: number }) {
  if (gap <= 2)  return <TrendingUp  className="w-3.5 h-3.5 text-emerald-400" />;
  if (gap <= 10) return <Minus        className="w-3.5 h-3.5 text-amber-400" />;
  return          <TrendingDown className="w-3.5 h-3.5 text-rose-400" />;
}

export default function IdolGapReport({ comparison }: IdolGapReportProps) {
  const idolName = comparison.idol.name;

  return (
    <div className="bg-[#121215] border border-purple-500/30 rounded-2xl p-4 shadow-xl space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Trophy className="w-4 h-4 text-purple-400" />
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-white block">
            Brecha vs. {idolName}
          </span>
          <span className="text-[9px] font-mono text-zinc-400">
            Objetivos ajustados a División {comparison.division}
          </span>
        </div>
      </div>

      {/* Radar axis breakdown */}
      <div className="space-y-2.5">
        {comparison.radarPoints.map(p => {
          const gap = Math.max(0, p.divisionTarget - p.athlete);
          const isClose = gap <= 5;
          return (
            <div key={p.metric} className="space-y-1">
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1.5">
                  <GapArrow gap={gap} />
                  <span className="font-bold text-white">{p.label}</span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span className="text-zinc-400">{p.athlete.toFixed(0)}%</span>
                  <span className="text-zinc-600">→</span>
                  <span className="text-amber-400">{p.divisionTarget.toFixed(0)}%</span>
                  <span className={`font-black ml-1 ${isClose ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {gap < 0.5 ? '✓' : `-${gap.toFixed(0)}%`}
                  </span>
                </div>
              </div>
              <GapBar value={p.athlete} max={p.divisionTarget > 0 ? p.divisionTarget : 100} />
            </div>
          );
        })}
      </div>

      {/* Top 5 zone gaps heatmap summary */}
      {comparison.topZoneGaps.length > 0 && (
        <div className="pt-2 border-t border-[#27272a]/60">
          <span className="text-[9px] font-mono font-bold uppercase text-zinc-400 block mb-2">
            Zonas con Mayor Brecha (14 Zonas FIBA)
          </span>
          <div className="space-y-1.5">
            {comparison.topZoneGaps.map(z => (
              <div key={z.zoneId} className="flex items-center justify-between bg-[#09090b] rounded-xl px-2.5 py-1.5 border border-[#27272a]">
                <span className="text-[10px] font-mono text-zinc-300">{z.label}</span>
                <span className={`text-[10px] font-black font-mono tabular-nums ${
                  z.gap < 5 ? 'text-emerald-400' : z.gap < 15 ? 'text-amber-400' : 'text-rose-400'
                }`}>
                  -{z.gap}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Overall gap summary */}
      <div className={`p-3 rounded-xl border text-center ${
        comparison.overallGapPct < 10
          ? 'bg-emerald-500/10 border-emerald-500/30'
          : comparison.overallGapPct < 25
          ? 'bg-amber-500/10 border-amber-500/30'
          : 'bg-rose-500/10 border-rose-500/30'
      }`}>
        <span className="text-[9px] font-mono text-zinc-400 block mb-0.5">Brecha Global vs Objetivo División</span>
        <span className={`text-2xl font-black font-mono tabular-nums ${
          comparison.overallGapPct < 10
            ? 'text-emerald-400'
            : comparison.overallGapPct < 25
            ? 'text-amber-400'
            : 'text-rose-400'
        }`}>
          -{comparison.overallGapPct.toFixed(1)}%
        </span>
        <span className="text-[9px] font-mono text-zinc-500 block mt-0.5">
          {comparison.overallGapPct < 5
            ? '🏆 Estás al nivel de tu ídolo en esta división'
            : comparison.overallGapPct < 15
            ? '🔥 Brecha pequeña — mantén el ritmo'
            : comparison.overallGapPct < 25
            ? '⚡ Brecha media — el plan adaptativo ya está en acción'
            : '🎯 Brecha alta — focus en las zonas críticas primero'}
        </span>
      </div>
    </div>
  );
}
