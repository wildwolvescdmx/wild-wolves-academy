'use client';

// ============================================================
// Wild Wolves CDMX — Idol Radar Chart (Recharts)
// src/modules/alpha-lab/idol-benchmark/IdolRadarChart.tsx
// ============================================================

import React, { useState } from 'react';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { IdolComparisonResult, RadarAxisPoint } from '../../../ai/brain/idolComparisonEngine';

interface IdolRadarChartProps {
  comparison: IdolComparisonResult;
}

type LayerMode = 'all' | 'athlete-division' | 'athlete-elite';

// ── Custom Tooltip ────────────────────────────────────────────
interface TooltipPayloadItem {
  name: string;
  value: number;
  color: string;
}
interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 shadow-2xl min-w-[150px]">
      <p className="text-[10px] font-mono font-bold text-[#d1fe17] mb-1 uppercase">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-3 text-[10px] font-mono">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="text-white font-black tabular-nums">{p.value.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
export default function IdolRadarChart({ comparison }: IdolRadarChartProps) {
  const [layerMode, setLayerMode] = useState<LayerMode>('all');

  const chartData = comparison.radarPoints.map((p: RadarAxisPoint) => ({
    metric: p.label,
    Atleta: Math.round(p.athlete),
    ['Objetivo División']: Math.round(p.divisionTarget),
    [`Élite ${comparison.idol.name.split(' ').pop()}`]: Math.round(p.eliteBenchmark),
  }));

  const showDivision = layerMode === 'all' || layerMode === 'athlete-division';
  const showElite    = layerMode === 'all' || layerMode === 'athlete-elite';

  const LAYER_BUTTONS: { key: LayerMode; label: string }[] = [
    { key: 'all',             label: 'Todos' },
    { key: 'athlete-division',label: 'vs División' },
    { key: 'athlete-elite',   label: 'vs Élite' },
  ];

  const eliteKey = `Élite ${comparison.idol.name.split(' ').pop()}`;

  return (
    <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-4 shadow-xl space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-black uppercase tracking-wider text-white block">
            Radar Comparativa IA
          </span>
          <span className="text-[9px] font-mono text-zinc-400">
            {comparison.idol.name} · División {comparison.division}
          </span>
        </div>
        {/* Gap badge */}
        <div className="text-right">
          <span className="text-[8px] font-mono text-zinc-500 block">Brecha promedio</span>
          <span className={`text-sm font-black font-mono tabular-nums ${
            comparison.overallGapPct < 10
              ? 'text-emerald-400'
              : comparison.overallGapPct < 25
              ? 'text-amber-400'
              : 'text-rose-400'
          }`}>
            -{comparison.overallGapPct.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Layer toggle */}
      <div className="flex items-center gap-1.5">
        {LAYER_BUTTONS.map(btn => (
          <button
            key={btn.key}
            onClick={() => setLayerMode(btn.key)}
            className={`px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold transition cursor-pointer ${
              layerMode === btn.key
                ? 'bg-[#d1fe17] text-black'
                : 'bg-[#09090b] text-zinc-400 border border-[#27272a] hover:text-white'
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="w-full" style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chartData} margin={{ top: 10, right: 20, bottom: 10, left: 20 }}>
            <PolarGrid stroke="#27272a" />
            <PolarAngleAxis
              dataKey="metric"
              tick={{ fill: '#71717a', fontSize: 9, fontFamily: 'monospace', fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: '#52525b', fontSize: 7 }}
              tickCount={4}
              stroke="transparent"
            />
            {/* Athlete — always shown */}
            <Radar
              name="Atleta"
              dataKey="Atleta"
              stroke="#d1fe17"
              fill="#d1fe17"
              fillOpacity={0.18}
              strokeWidth={2}
              dot={{ r: 3, fill: '#d1fe17', strokeWidth: 0 }}
            />
            {/* Division target */}
            {showDivision && (
              <Radar
                name="Objetivo División"
                dataKey="Objetivo División"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.08}
                strokeWidth={1.5}
                strokeDasharray="4 2"
                dot={{ r: 2, fill: '#f59e0b', strokeWidth: 0 }}
              />
            )}
            {/* Elite benchmark */}
            {showElite && (
              <Radar
                name={eliteKey}
                dataKey={eliteKey}
                stroke="#6366f1"
                fill="#6366f1"
                fillOpacity={0.08}
                strokeWidth={1.5}
                strokeDasharray="2 3"
                dot={{ r: 2, fill: '#6366f1', strokeWidth: 0 }}
              />
            )}
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 9, fontFamily: 'monospace', paddingTop: 8, color: '#a1a1aa' }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Strongest / Weakest axis pills */}
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2">
          <span className="text-[8px] font-mono text-emerald-400 block">Punto Más Fuerte</span>
          <span className="text-[10px] font-black text-emerald-300">
            {comparison.radarPoints.find(p => p.metric === comparison.strongestAxis)?.label ?? '—'}
          </span>
        </div>
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-2">
          <span className="text-[8px] font-mono text-rose-400 block">Mayor Brecha</span>
          <span className="text-[10px] font-black text-rose-300">
            {comparison.radarPoints.find(p => p.metric === comparison.weakestAxis)?.label ?? '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
