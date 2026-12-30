'use client';

// ============================================================
// Wild Wolves CDMX — Idol Benchmark Tab (Full Orchestrator)
// src/modules/alpha-lab/idol-benchmark/IdolBenchmarkTab.tsx
// ============================================================

import React, { useState, useMemo, useEffect } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';
import { AthleteProfile, IdolId, ShootingSession } from '../../../types/wildwolves';
import { idolComparisonEngine, IdolComparisonResult } from '../../../ai/brain/idolComparisonEngine';
import { rootCauseEngine, AIAdjustmentCard } from '../../../ai/brain/rootCauseEngine';
import { AdaptiveDrillPlan } from '../../../types/wildwolves';
import { getIdolsForPosition } from '../../../ai/brain/idolBenchmarkData';
import IdolSelectorPanel from './IdolSelectorPanel';
import IdolRadarChart from './IdolRadarChart';
import IdolGapReport from './IdolGapReport';
import AIRationaleCard from './AIRationaleCard';

interface IdolBenchmarkTabProps {
  athlete: AthleteProfile;
  sessions: ShootingSession[];
}

const STORAGE_KEY = 'ww_idol_selection';

function loadStoredIdol(athleteId: string): IdolId | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${athleteId}`);
    return raw ? (JSON.parse(raw) as IdolId) : null;
  } catch { return null; }
}

function saveIdol(athleteId: string, idolId: IdolId) {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(`${STORAGE_KEY}_${athleteId}`, JSON.stringify(idolId)); } catch { /* noop */ }
}

export default function IdolBenchmarkTab({ athlete, sessions }: IdolBenchmarkTabProps) {
  // ── Idol selection ────────────────────────────────────────
  const defaultIdols = getIdolsForPosition(athlete.position);
  const [selectedIdolId, setSelectedIdolId] = useState<IdolId | null>(() => {
    return athlete.idolId ?? loadStoredIdol(athlete.id) ?? defaultIdols[0] ?? null;
  });

  // Persist idol selection
  useEffect(() => {
    if (selectedIdolId) saveIdol(athlete.id, selectedIdolId);
  }, [athlete.id, selectedIdolId]);

  // Reset idol when athlete changes
  useEffect(() => {
    const stored = loadStoredIdol(athlete.id);
    setSelectedIdolId(athlete.idolId ?? stored ?? getIdolsForPosition(athlete.position)[0] ?? null);
  }, [athlete.id, athlete.idolId, athlete.position]);

  // ── Computed data ────────────────────────────────────────
  const comparison: IdolComparisonResult | null = useMemo(() => {
    if (!selectedIdolId) return null;
    return idolComparisonEngine.compare(athlete, sessions, selectedIdolId);
  }, [athlete, sessions, selectedIdolId]);

  const adaptivePlan: AdaptiveDrillPlan = useMemo(() => {
    return rootCauseEngine.generateAdaptivePlan(athlete, sessions, selectedIdolId ?? undefined);
  }, [athlete, sessions, selectedIdolId]);

  const adjustmentCard: AIAdjustmentCard = useMemo(() => {
    const idolGapCtx = comparison
      ? `Brecha global vs ${comparison.idol.name} (Div. ${athlete.division}): -${comparison.overallGapPct.toFixed(1)}%. Mayor brecha en ${
          comparison.radarPoints.find(p => p.metric === comparison.weakestAxis)?.label ?? '—'
        }.`
      : undefined;
    return rootCauseEngine.buildAIAdjustmentCard(adaptivePlan, null, idolGapCtx);
  }, [adaptivePlan, comparison, athlete.division]);

  // ── Refresh ───────────────────────────────────────────────
  const [refreshKey, setRefreshKey] = useState(0);
  const handleRefresh = () => setRefreshKey(k => k + 1);

  return (
    <div key={refreshKey} className="space-y-3.5">
      {/* Refresh button */}
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-mono text-zinc-500 uppercase font-bold">
          🐺 Alpha Lab — Comparativa vs Ídolos
        </span>
        <button
          type="button"
          onClick={handleRefresh}
          className="flex items-center gap-1 text-[9px] font-mono text-zinc-400 hover:text-[#d1fe17] transition cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          Actualizar
        </button>
      </div>

      {/* 1. Idol Selector */}
      <IdolSelectorPanel
        position={athlete.position}
        selectedIdolId={selectedIdolId}
        onSelectIdol={setSelectedIdolId}
      />

      {/* 2. Radar Chart */}
      {comparison ? (
        <IdolRadarChart comparison={comparison} />
      ) : (
        <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-6 flex items-center justify-center gap-2 text-zinc-500">
          <AlertCircle className="w-4 h-4" />
          <span className="text-xs font-mono">Selecciona un ídolo para ver la comparativa</span>
        </div>
      )}

      {/* 3. Gap Report */}
      {comparison && <IdolGapReport comparison={comparison} />}

      {/* 4. AI Rationale + Adaptive Plan */}
      <AIRationaleCard plan={adaptivePlan} adjustmentCard={adjustmentCard} />
    </div>
  );
}
