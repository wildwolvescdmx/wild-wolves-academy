// ============================================================
// Wild Wolves CDMX — Idol Comparison Engine
// src/ai/brain/idolComparisonEngine.ts
// STAGE 1 — Brain Agent Exclusive File
// ============================================================

import {
  AthleteProfile,
  Division,
  IdolBenchmarkProfile,
  IdolId,
  ShootingSession,
  CourtZoneId,
} from '../../types/wildwolves';
import { IDOL_ROSTER } from './idolBenchmarkData';

// ─── Radar axis labels ────────────────────────────────────────
export type RadarMetricKey =
  | 'tc'
  | 'efg'
  | 'ts'
  | 'releaseTime'
  | 'releaseAngle'
  | 'paintZone'
  | 'midZone'
  | 'threeZone';

export interface RadarAxisPoint {
  metric: RadarMetricKey;
  label: string;           // Spanish UI label
  athlete: number;         // 0-100 normalized
  divisionTarget: number;  // 0-100 normalized (division-adjusted idol)
  eliteBenchmark: number;  // 0-100 normalized (raw idol)
}

// ─── Full comparison result ───────────────────────────────────
export interface IdolComparisonResult {
  athleteId: string;
  idolId: IdolId;
  division: Division;
  idol: IdolBenchmarkProfile;
  radarPoints: RadarAxisPoint[];
  overallGapPct: number;        // mean gap across all axes (0-100, lower = closer to idol)
  strongestAxis: RadarMetricKey;
  weakestAxis: RadarMetricKey;
  topZoneGaps: { zoneId: CourtZoneId; gap: number; label: string }[];
  generatedAt: string;
}

// ─── Division-normalized targets ─────────────────────────────
const DIVISION_TARGETS: Record<Division, {
  tc: number; efg: number; ts: number;
  releaseTime: number; releaseAngle: number;
}> = {
  Juvenil:  { tc: 38, efg: 46, ts: 50, releaseTime: 70, releaseAngle: 60 },
  Varonil:  { tc: 44, efg: 52, ts: 56, releaseTime: 80, releaseAngle: 72 },
  Femenil:  { tc: 42, efg: 50, ts: 54, releaseTime: 75, releaseAngle: 68 },
};

// ─── Zone group names ──────────────────────────────────────────
const ZONE_LABELS: Partial<Record<CourtZoneId, string>> = {
  paint: 'Pintura',
  restricted_rim: 'Canasta Restringida',
  short_corner_left: 'Esquina Corta Izq',
  short_corner_right: 'Esquina Corta Der',
  elbow_left: 'Codo Izquierdo',
  elbow_right: 'Codo Derecho',
  mid_center: 'Media Distancia Centro',
  mid_left: 'Media Distancia Izq',
  mid_right: 'Media Distancia Der',
  three_corner_left: 'Triple Esquina Izq',
  three_wing_left: 'Triple Ala Izq',
  three_top_key: 'Triple Clave',
  three_wing_right: 'Triple Ala Der',
  three_corner_right: 'Triple Esquina Der',
};

// ─── Helpers ──────────────────────────────────────────────────

function clamp(v: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, v));
}

/** Derive TC% from shooting sessions; fall back to careerStats */
function athleteTcPct(athlete: AthleteProfile, sessions: ShootingSession[]): number {
  if (sessions.length > 0) {
    const made = sessions.reduce((s, ss) => s + ss.totalMade, 0);
    const att  = sessions.reduce((s, ss) => s + ss.totalAttempted, 0);
    if (att > 0) return clamp((made / att) * 100);
  }
  return clamp(athlete.careerStats.fgPct);
}

/** eFG% = (FGM + 0.5 * 3PM) / FGA  — approximated from careerStats */
function athleteEfgPct(athlete: AthleteProfile, sessions: ShootingSession[]): number {
  if (sessions.length > 0) {
    let fgm = 0, fga = 0, tpm = 0;
    sessions.forEach(ss => {
      fgm += ss.totalMade;
      fga += ss.totalAttempted;
      const threeAtts = [
        ss.zoneStats['three_corner_left'], ss.zoneStats['three_corner_right'],
        ss.zoneStats['three_wing_left'],   ss.zoneStats['three_wing_right'],
        ss.zoneStats['three_top_key'],
        ss.zoneStats['spot_corner_left'],  ss.zoneStats['spot_corner_right'],
        ss.zoneStats['spot_wing_left'],    ss.zoneStats['spot_wing_right'],
        ss.zoneStats['spot_top_key'],
      ];
      threeAtts.forEach(z => { if (z) tpm += z.makes; });
    });
    if (fga > 0) return clamp(((fgm + 0.5 * tpm) / fga) * 100);
  }
  return clamp(athlete.careerStats.efgPct);
}

/** TS% = PTS / (2 * (FGA + 0.44 * FTA)) — approximate using efg * 1.06 */
function athleteTsPct(athlete: AthleteProfile, sessions: ShootingSession[]): number {
  const efg = athleteEfgPct(athlete, sessions);
  return clamp(efg * 1.06);
}

/** Average release angle from biomechanicsFrames across sessions (normalized 0-100) */
function athleteReleaseAngle(sessions: ShootingSession[]): number {
  let total = 0, count = 0;
  sessions.forEach(ss => {
    ss.biomechanicsFrames?.forEach(f => {
      // releaseHeightRatio used as proxy for arc; map 0.6-0.9 → 0-100
      total += clamp((f.releaseHeightRatio - 0.5) * 200);
      count++;
    });
  });
  if (count > 0) return clamp(total / count);
  return 60; // default mid-range
}

/** Approximate release time from elbow angle — faster release = tighter angle at top */
function athleteReleaseTime(sessions: ShootingSession[]): number {
  let total = 0, count = 0;
  sessions.forEach(ss => {
    ss.biomechanicsFrames?.forEach(f => {
      // Ideal elbow 85-95° → score 90-100; each degree off costs ~1 pt
      const deviation = Math.abs(f.elbowAngleDeg - 90);
      total += clamp(100 - deviation * 1.5);
      count++;
    });
  });
  if (count > 0) return clamp(total / count);
  return 65;
}

/** Aggregate zone pct (makes/attempts) across sessions for a set of zone IDs */
function zoneGroupPct(sessions: ShootingSession[], zoneIds: CourtZoneId[]): number {
  let made = 0, att = 0;
  sessions.forEach(ss => {
    zoneIds.forEach(z => {
      const stat = ss.zoneStats[z];
      if (stat) { made += stat.makes; att += stat.attempts; }
    });
  });
  return att > 0 ? clamp((made / att) * 100) : 45;
}

const PAINT_ZONES: CourtZoneId[] = ['paint', 'restricted_rim'];
const MID_ZONES: CourtZoneId[]   = ['elbow_left', 'elbow_right', 'mid_center', 'mid_left', 'mid_right', 'short_corner_left', 'short_corner_right'];
const THREE_ZONES: CourtZoneId[] = ['three_corner_left', 'three_wing_left', 'three_top_key', 'three_wing_right', 'three_corner_right', 'spot_corner_left', 'spot_wing_left', 'spot_top_key', 'spot_wing_right', 'spot_corner_right'];

/** Idol zone group pct */
function idolZoneGroupPct(idol: IdolBenchmarkProfile, zoneIds: CourtZoneId[], norm?: number): number {
  let made = 0, att = 0;
  zoneIds.forEach(z => {
    const stat = idol.zoneSplits[z];
    if (stat) { made += stat.makes * (norm ?? 1); att += stat.attempts; }
  });
  return att > 0 ? clamp((made / att) * 100) : 40;
}

// ─── Main Engine ──────────────────────────────────────────────

class IdolComparisonEngine {

  public compare(
    athlete: AthleteProfile,
    sessions: ShootingSession[],
    idolId: IdolId,
  ): IdolComparisonResult {
    const idol = IDOL_ROSTER[idolId];
    const division = athlete.division;
    const norm = idol.divisionNormalizers[division];
    const divTargets = DIVISION_TARGETS[division];

    // ── Athlete metrics ──────────────────────────────────────
    const aTc            = athleteTcPct(athlete, sessions);
    const aEfg           = athleteEfgPct(athlete, sessions);
    const aTs            = athleteTsPct(athlete, sessions);
    const aReleaseAngle  = athleteReleaseAngle(sessions);
    const aReleaseTime   = athleteReleaseTime(sessions);
    const aPaint         = zoneGroupPct(sessions, PAINT_ZONES);
    const aMid           = zoneGroupPct(sessions, MID_ZONES);
    const aThree         = zoneGroupPct(sessions, THREE_ZONES);

    // ── Elite benchmarks (raw idol) ───────────────────────────
    const eTc    = idol.careerPct.fg;
    const eEfg   = clamp(idol.careerPct.fg * 1.06 + (idol.careerPct.threePt * 0.4)); // approx eFG
    const eTs    = clamp(eEfg * 1.06);
    const eAngle = 90;  // elite shooters normalized at 90
    const eTime  = 92;
    const ePaint = idolZoneGroupPct(idol, PAINT_ZONES);
    const eMid   = idolZoneGroupPct(idol, MID_ZONES);
    const eThree = idolZoneGroupPct(idol, THREE_ZONES);

    // ── Division-normalized targets ───────────────────────────
    const dTc    = clamp(eTc * norm);
    const dEfg   = clamp(eEfg * norm);
    const dTs    = clamp(eTs * norm);
    const dAngle = clamp(eAngle * (norm + 0.05)); // close to elite even at division
    const dTime  = clamp(eTime * norm);
    const dPaint = idolZoneGroupPct(idol, PAINT_ZONES, norm);
    const dMid   = idolZoneGroupPct(idol, MID_ZONES, norm);
    const dThree = idolZoneGroupPct(idol, THREE_ZONES, norm);

    const radarPoints: RadarAxisPoint[] = [
      { metric: 'tc',          label: 'TC%',            athlete: aTc,          divisionTarget: dTc,    eliteBenchmark: eTc },
      { metric: 'efg',         label: 'eFG%',           athlete: aEfg,         divisionTarget: dEfg,   eliteBenchmark: eEfg },
      { metric: 'ts',          label: 'True Shooting',  athlete: aTs,          divisionTarget: dTs,    eliteBenchmark: eTs },
      { metric: 'releaseAngle',label: 'Arco Lanzam.',   athlete: aReleaseAngle,divisionTarget: dAngle, eliteBenchmark: eAngle },
      { metric: 'releaseTime', label: 'Tiempo Solt.',   athlete: aReleaseTime, divisionTarget: dTime,  eliteBenchmark: eTime },
      { metric: 'paintZone',   label: 'Zona Pintura',   athlete: aPaint,       divisionTarget: dPaint, eliteBenchmark: ePaint },
      { metric: 'midZone',     label: 'Media Distancia',athlete: aMid,         divisionTarget: dMid,   eliteBenchmark: eMid },
      { metric: 'threeZone',   label: 'Zona Triple',    athlete: aThree,       divisionTarget: dThree, eliteBenchmark: eThree },
    ];

    // ── Gap analysis ──────────────────────────────────────────
    const gaps = radarPoints.map(p => ({
      metric: p.metric,
      gap: p.divisionTarget - p.athlete,
    }));

    const overallGapPct = clamp(
      gaps.reduce((s, g) => s + Math.max(0, g.gap), 0) / gaps.length
    );

    const sorted = [...gaps].sort((a, b) => b.gap - a.gap);
    const weakestAxis = sorted[0]?.metric ?? 'tc';
    const strongestAxis = sorted[sorted.length - 1]?.metric ?? 'paintZone';

    // ── Top zone gaps (heatmap-level, 14 zones) ───────────────
    const zoneKeys = Object.keys(ZONE_LABELS) as CourtZoneId[];
    const topZoneGaps = zoneKeys
      .map(z => {
        const idolStat = idol.zoneSplits[z];
        const idolNormPct = idolStat ? clamp((idolStat.makes * norm) / idolStat.attempts * 100) : 0;
        let athPct = 0;
        let made = 0, att = 0;
        sessions.forEach(ss => {
          const stat = ss.zoneStats[z];
          if (stat) { made += stat.makes; att += stat.attempts; }
        });
        if (att > 0) athPct = clamp((made / att) * 100);
        return {
          zoneId: z,
          gap: Math.max(0, Math.round(idolNormPct - athPct)),
          label: ZONE_LABELS[z] ?? z,
        };
      })
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 5);

    return {
      athleteId: athlete.id,
      idolId,
      division,
      idol,
      radarPoints,
      overallGapPct,
      strongestAxis,
      weakestAxis,
      topZoneGaps,
      generatedAt: new Date().toISOString(),
    };
  }

  /** Get idol data by id */
  public getIdol(id: IdolId): IdolBenchmarkProfile {
    return IDOL_ROSTER[id];
  }
}

export const idolComparisonEngine = new IdolComparisonEngine();
