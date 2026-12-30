// ============================================================
// Wild Wolves CDMX — Closed-Loop Root-Cause & Adaptive Plan Engine
// src/ai/brain/rootCauseEngine.ts
// STAGE 1 — Brain Agent Exclusive File
// ============================================================

import {
  AthleteProfile,
  AdaptiveDrillPlan,
  DrillRootCause,
  PureSweatDrill,
  CourtZoneId,
  BiomechanicsFrame,
  ShootingSession,
  IdolId,
} from '../../types/wildwolves';

// ─── Session summary ──────────────────────────────────────────
interface SessionSummary {
  date: string;
  tcPct: number;
  earlyTcPct: number;    // first half of session
  lateTcPct: number;     // second half of session
  avgElbowAngle: number;
  avgReleaseAngle: number; // releaseHeightRatio converted to degrees
  avgKneeFlex: number;
  weakestZoneId: CourtZoneId;
  weakestZonePct: number;
}

// ─── Thresholds ───────────────────────────────────────────────
const FATIGUE_DECAY_THRESHOLD  = 8;   // % drop from early to late session
const ELBOW_FLAW_THRESHOLD     = 100; // degrees — above = mechanical flaw
const FLAT_ARC_THRESHOLD       = 42;  // release angle degrees — below = flat arc
const CONSISTENCY_VAR_THRESHOLD= 15;  // SD% across sessions

// ─── Drill library ───────────────────────────────────────────
const DRILL_LIBRARY: PureSweatDrill[] = [
  // ── Fatigue / Conditioning ─────────────────────────────────
  {
    drillId: 'ps_jump_rope_hiit',
    name: 'Cuerda HIIT Progresiva',
    description: 'Series de cuerda de alta intensidad para elevar umbral aeróbico y láctico.',
    durationMinutes: 12,
    sets: 5,
    reps: 50,
    restSeconds: 30,
    intensity: 'high',
    targetZones: [],
    coachCue: 'Mantén cadencia alta los primeros 30 seg. Descansa 30 seg. Repite 5 veces.',
    progressionCriteria: 'Cuando mantengas >45 rpm sin caídas de TC% en la segunda mitad de sesión.',
  },
  {
    drillId: 'ps_plyometrics_box',
    name: 'Pliometría de Caja (3 Fases)',
    description: 'Saltos en caja para potencia de piernas y tiempo de contacto en tiro.',
    durationMinutes: 10,
    sets: 4,
    reps: 8,
    restSeconds: 45,
    intensity: 'high',
    targetZones: ['paint', 'restricted_rim'],
    coachCue: 'Bajar lento, explotar rápido. Pausa de 1 seg arriba antes de bajar.',
    progressionCriteria: 'Cuando el tiempo de contacto baje de 0.25 seg medido en cronómetro.',
  },
  {
    drillId: 'ps_recovery_stretch',
    name: 'Estiramiento de Recuperación Activa',
    description: 'Rutina de movilidad de cadera y hombro para acelerar recuperación.',
    durationMinutes: 15,
    sets: 1,
    restSeconds: 0,
    intensity: 'recovery',
    targetZones: [],
    coachCue: 'Movimientos lentos y controlados. Respira profundo en cada posición.',
    progressionCriteria: 'Completar rutina completa sin dolor.',
  },

  // ── Mechanical Flaws ───────────────────────────────────────
  {
    drillId: 'ps_wall_elbow_drill',
    name: 'Tiro de Pared (Corrección de Codo)',
    description: 'Tiros de 1 mano contra la pared para alinear codo en 90°.',
    durationMinutes: 8,
    sets: 3,
    reps: 15,
    restSeconds: 20,
    intensity: 'moderate',
    targetZones: [],
    targetBiomechanicsMetric: 'elbowAngleDeg',
    coachCue: '¡Codo apuntando al aro! Sin separarlo del cuerpo. Muñeca hacia adelante al soltar.',
    progressionCriteria: 'Cuando el ángulo de codo promedio esté entre 85°-95° en 3 sesiones consecutivas.',
  },
  {
    drillId: 'ps_form_shooting_close',
    name: 'Mecánica de Tiro (2 Metros)',
    description: 'Tiros estáticos desde 2 metros con pausa en el quiebre para fijar mecánica.',
    durationMinutes: 10,
    sets: 4,
    reps: 10,
    restSeconds: 30,
    intensity: 'moderate',
    targetZones: ['restricted_rim', 'paint'],
    targetBiomechanicsMetric: 'releaseHeightRatio',
    coachCue: 'Pausa de 2 seg en posición de tiro. Libera en el vértice del salto.',
    progressionCriteria: 'TC% > 75% desde 2m en 2 sesiones consecutivas.',
  },
  {
    drillId: 'ps_arc_elevation',
    name: 'Elevación de Arco (50° Target)',
    description: 'Series de tiros medios con cinta de meta en trayectoria para arc training.',
    durationMinutes: 12,
    sets: 3,
    reps: 12,
    restSeconds: 25,
    intensity: 'moderate',
    targetZones: ['mid_center', 'elbow_left', 'elbow_right'],
    targetBiomechanicsMetric: 'wristSnapScore',
    coachCue: 'Apunta al techo, no al aro. El balón debe pasar 30 cm sobre el aro en su trayectoria.',
    progressionCriteria: 'TC% > 50% con arco visible >48° en video análisis.',
  },
  {
    drillId: 'ps_cap_three_volume',
    name: 'Restricción de Triples + Forma (Mid Focus)',
    description: 'Limitar 3PT a máx 5 por sesión. Redirigir volumen a media distancia con forma correcta.',
    durationMinutes: 15,
    sets: 3,
    reps: 12,
    restSeconds: 20,
    intensity: 'moderate',
    targetZones: ['elbow_left', 'elbow_right', 'mid_center', 'short_corner_left', 'short_corner_right'],
    coachCue: 'Hoy sólo media distancia. Dobla la exigencia de mecánica antes de recuperar volumen de triples.',
    progressionCriteria: 'TC% media distancia > 45% antes de volver a triples a volumen normal.',
  },

  // ── Zone Weakness ──────────────────────────────────────────
  {
    drillId: 'ps_corner_three_drill',
    name: 'Triples desde Esquina (Catch & Shoot)',
    description: '3 repeticiones en L desde esquina. Catch rápido y tiro sin bote.',
    durationMinutes: 12,
    sets: 4,
    reps: 10,
    restSeconds: 25,
    intensity: 'moderate',
    targetZones: ['three_corner_left', 'three_corner_right', 'spot_corner_left', 'spot_corner_right'],
    coachCue: 'Pies listos antes de recibir. Balance sobre bola del pie delantero.',
    progressionCriteria: 'TC% > 38% desde esquina en 3 sesiones.',
  },
  {
    drillId: 'ps_paint_attack',
    name: 'Ataque a Pintura (2 Pasos)',
    description: 'Drive desde codo con finalización en bandeja o gancho.',
    durationMinutes: 10,
    sets: 4,
    reps: 8,
    restSeconds: 20,
    intensity: 'high',
    targetZones: ['paint', 'restricted_rim'],
    coachCue: 'Dos pasos máximo. Hombro al aro. Finaliza arriba con la mano fuerte.',
    progressionCriteria: 'TC% desde pintura > 60% en 2 sesiones.',
  },
  {
    drillId: 'ps_mid_range_mamba',
    name: 'Media Distancia Mamba (Codos)',
    description: 'Tiro en suspensión desde codo izquierdo y derecho. 10 tiros alternados.',
    durationMinutes: 12,
    sets: 3,
    reps: 10,
    restSeconds: 30,
    intensity: 'moderate',
    targetZones: ['elbow_left', 'elbow_right'],
    coachCue: 'Mismo punto de salto. Mismo punto de liberación. Repite como máquina.',
    progressionCriteria: 'TC% > 48% desde codos en 3 sesiones.',
  },
];

// ─── Helper: summarize a list of sessions ─────────────────────
function summarizeSession(session: ShootingSession): SessionSummary {
  const made = session.totalMade;
  const att  = session.totalAttempted;
  const tcPct = att > 0 ? (made / att) * 100 : 0;

  // Approximate early/late split from frames if available
  let earlyTcPct = tcPct;
  let lateTcPct  = tcPct;
  const frames: BiomechanicsFrame[] = session.biomechanicsFrames ?? [];
  if (frames.length >= 4) {
    const half = Math.floor(frames.length / 2);
    const earlyFrames = frames.slice(0, half);
    const lateFrames  = frames.slice(half);
    const earlyScore = earlyFrames.reduce((s, f) => s + (f.wristSnapScore ?? 80), 0) / earlyFrames.length;
    const lateScore  = lateFrames.reduce((s, f) => s + (f.wristSnapScore ?? 80), 0) / lateFrames.length;
    // Map score delta to TC% proxy
    earlyTcPct = tcPct + (earlyScore - 80) * 0.3;
    lateTcPct  = tcPct + (lateScore  - 80) * 0.3;
  }

  const avgElbowAngle   = frames.length > 0
    ? frames.reduce((s, f) => s + f.elbowAngleDeg, 0) / frames.length
    : 90;
  const avgReleaseAngle = frames.length > 0
    ? frames.reduce((s, f) => s + f.releaseHeightRatio * 60, 0) / frames.length
    : 46;
  const avgKneeFlex = frames.length > 0
    ? frames.reduce((s, f) => s + f.kneeAngleDeg, 0) / frames.length
    : 115;

  // Find weakest zone
  let weakestZoneId: CourtZoneId = 'three_top_key';
  let weakestZonePct = 100;
  (Object.entries(session.zoneStats) as [CourtZoneId, { makes: number; attempts: number }][]).forEach(([zId, stat]) => {
    if (stat.attempts >= 2) {
      const pct = (stat.makes / stat.attempts) * 100;
      if (pct < weakestZonePct) {
        weakestZonePct = pct;
        weakestZoneId = zId;
      }
    }
  });

  return {
    date: session.date,
    tcPct,
    earlyTcPct,
    lateTcPct,
    avgElbowAngle,
    avgReleaseAngle,
    avgKneeFlex,
    weakestZoneId,
    weakestZonePct,
  };
}

// ─── Main Engine ──────────────────────────────────────────────

export interface RootCauseAnalysis {
  rootCause: DrillRootCause;
  isFatigueDecay: boolean;
  fatigueScore: number;
  mechanicalFlareScore: number;
  primaryWeakZone?: CourtZoneId;
  aiRationale: string;
  aiRationaleShort: string; // one-liner for card
}

export interface AIAdjustmentCard {
  triggerDate: string;
  rootCause: DrillRootCause;
  isFatigueDecay: boolean;
  reasoning: string[];         // bullet points (Spanish)
  drillsAdded: string[];
  drillsRemoved: string[];
  idolGapContext?: string;     // e.g. "Tu brecha en triple ala izq vs Curry: -18%"
}

class RootCauseEngine {

  public analyze(
    athlete: AthleteProfile,
    sessions: ShootingSession[],
  ): RootCauseAnalysis {
    if (sessions.length === 0) {
      return {
        rootCause: 'zone_weakness',
        isFatigueDecay: false,
        fatigueScore: 0,
        mechanicalFlareScore: 0,
        aiRationale: 'Sin sesiones registradas. Comienza una sesión en Cámara IA para activar el diagnóstico.',
        aiRationaleShort: 'Sin datos — Registra tu primera sesión.',
      };
    }

    const summaries = sessions.slice(-8).map(summarizeSession); // last 8 sessions
    const latest = summaries[summaries.length - 1];

    // 1. Fatigue Decay: late-session accuracy drops vs early-session
    const avgDecay = summaries.reduce((s, sm) => s + (sm.earlyTcPct - sm.lateTcPct), 0) / summaries.length;
    const isFatigueDecay = avgDecay >= FATIGUE_DECAY_THRESHOLD;
    const fatigueScore = Math.min(100, Math.round(avgDecay * 5));

    // 2. Mechanical Flaw: elbow > 100° or flat arc < 42°
    const avgElbow = summaries.reduce((s, sm) => s + sm.avgElbowAngle, 0) / summaries.length;
    const avgArc   = summaries.reduce((s, sm) => s + sm.avgReleaseAngle, 0) / summaries.length;
    const elbowFlaw = avgElbow > ELBOW_FLAW_THRESHOLD;
    const flatArc   = avgArc   < FLAT_ARC_THRESHOLD;
    const isMechanical = elbowFlaw || flatArc;
    const mechanicalFlareScore = Math.min(100, Math.round(
      (elbowFlaw ? (avgElbow - ELBOW_FLAW_THRESHOLD) * 3 : 0) +
      (flatArc   ? (FLAT_ARC_THRESHOLD - avgArc) * 4 : 0)
    ));

    // 3. Consistency gap: std-dev across session TC%
    const mean = summaries.reduce((s, sm) => s + sm.tcPct, 0) / summaries.length;
    const variance = summaries.reduce((s, sm) => s + Math.pow(sm.tcPct - mean, 2), 0) / summaries.length;
    const stdDev = Math.sqrt(variance);
    const isConsistencyGap = stdDev > CONSISTENCY_VAR_THRESHOLD;

    // ── Root cause priority: fatigue > mechanical > consistency > zone
    let rootCause: DrillRootCause;
    let aiRationale: string;
    let aiRationaleShort: string;

    if (isFatigueDecay && mechanicalFlareScore > 30) {
      rootCause = 'fatigue_decay';
      aiRationale = `Detecté caída de efectividad de ${avgDecay.toFixed(1)}% entre la primera y segunda mitad de tus últimas ${summaries.length} sesiones. Además, tu codo promedia ${avgElbow.toFixed(0)}° al liberar. La fatiga acumulada desactiva la cadena cinética, abriendo el codo. Prescripción: HIIT con cuerda + pliometría para mejorar umbral. Después se ataca la mecánica de codo.`;
      aiRationaleShort = `Fatiga detectada: caída ${avgDecay.toFixed(1)}% en 2a mitad + codo desviado.`;
    } else if (isFatigueDecay) {
      rootCause = 'fatigue_decay';
      aiRationale = `Tu efectividad cae ${avgDecay.toFixed(1)}% en promedio entre la primera y segunda mitad de sesión (${summaries.length} sesiones analizadas). Señal clara de fatiga muscular acumulada. Plan: saltos en caja + series de cuerda HIIT para elevar umbral anaeróbico.`;
      aiRationaleShort = `Fatiga: caída promedio ${avgDecay.toFixed(1)}% en 2a mitad de sesión.`;
    } else if (elbowFlaw) {
      rootCause = 'mechanical_flare';
      aiRationale = `Tu codo promedia ${avgElbow.toFixed(0)}° al liberar (ideal: 85°–95°). Esto aplana el arco y reduce la ventana de entrada al aro. Prescripción: drill de pared + tiro de forma a 2m. Triple volume reducido hasta normalizar ángulo de codo.`;
      aiRationaleShort = `Codo desviado: ${avgElbow.toFixed(0)}° promedio (límite: 100°).`;
    } else if (flatArc) {
      rootCause = 'mechanical_flare';
      aiRationale = `Tu arco de lanzamiento promedia ${avgArc.toFixed(0)}° (mínimo recomendado: 42°). Un arco plano reduce la probabilidad de enceste incluso con buena dirección. Drill: elevación de arco a 50° con cinta de referencia.`;
      aiRationaleShort = `Arco plano: ${avgArc.toFixed(0)}° promedio (mínimo: 42°).`;
    } else if (isConsistencyGap) {
      rootCause = 'consistency_gap';
      aiRationale = `Tu TC% varía ±${stdDev.toFixed(1)}% entre sesiones (desviación alta). Mecánica inestable que se rompe en partido. Protocolo: repetición bloqueada de tiros de media con pausa fija antes de liberar.`;
      aiRationaleShort = `Inconsistencia alta: TC% varía ±${stdDev.toFixed(1)}% entre sesiones.`;
    } else {
      rootCause = 'zone_weakness';
      aiRationale = `Tu mecánica global es estable y sin fatiga marcada. El área prioritaria de mejora es ${latest.weakestZoneId.replace(/_/g, ' ')} (${latest.weakestZonePct.toFixed(0)}% TC). Redirigiendo volumen de práctica a esa zona.`;
      aiRationaleShort = `Debilidad de zona en ${latest.weakestZoneId.replace(/_/g, ' ')}.`;
    }

    return {
      rootCause,
      isFatigueDecay: isFatigueDecay && rootCause === 'fatigue_decay',
      fatigueScore,
      mechanicalFlareScore,
      primaryWeakZone: latest.weakestZoneId,
      aiRationale,
      aiRationaleShort,
    };
  }

  public generateAdaptivePlan(
    athlete: AthleteProfile,
    sessions: ShootingSession[],
    idolId?: IdolId,
  ): AdaptiveDrillPlan {
    const analysis = this.analyze(athlete, sessions);
    const { rootCause, isFatigueDecay, fatigueScore, mechanicalFlareScore, primaryWeakZone } = analysis;

    let selectedDrills: PureSweatDrill[];

    if (isFatigueDecay && mechanicalFlareScore > 30) {
      // Both: conditioning first, then form work
      selectedDrills = [
        this._getDrill('ps_jump_rope_hiit'),
        this._getDrill('ps_plyometrics_box'),
        this._getDrill('ps_form_shooting_close'),
        this._getDrill('ps_wall_elbow_drill'),
        this._getDrill('ps_recovery_stretch'),
      ];
    } else if (isFatigueDecay) {
      selectedDrills = [
        this._getDrill('ps_jump_rope_hiit'),
        this._getDrill('ps_plyometrics_box'),
        this._getDrill('ps_recovery_stretch'),
      ];
    } else if (rootCause === 'mechanical_flare') {
      // Check if it's elbow or arc
      const latestFrames = sessions.slice(-3).flatMap(s => s.biomechanicsFrames ?? []);
      const avgElbow = latestFrames.length > 0
        ? latestFrames.reduce((s, f) => s + f.elbowAngleDeg, 0) / latestFrames.length
        : 90;
      if (avgElbow > ELBOW_FLAW_THRESHOLD) {
        selectedDrills = [
          this._getDrill('ps_wall_elbow_drill'),
          this._getDrill('ps_form_shooting_close'),
          this._getDrill('ps_cap_three_volume'),
        ];
      } else {
        selectedDrills = [
          this._getDrill('ps_arc_elevation'),
          this._getDrill('ps_form_shooting_close'),
          this._getDrill('ps_cap_three_volume'),
        ];
      }
    } else if (rootCause === 'consistency_gap') {
      selectedDrills = [
        this._getDrill('ps_mid_range_mamba'),
        this._getDrill('ps_form_shooting_close'),
        this._getDrill('ps_paint_attack'),
      ];
    } else {
      // Zone weakness — pick zone-specific drills
      const zone = primaryWeakZone ?? 'three_top_key';
      if (zone.includes('three') || zone.includes('spot')) {
        selectedDrills = [
          this._getDrill('ps_corner_three_drill'),
          this._getDrill('ps_arc_elevation'),
          this._getDrill('ps_mid_range_mamba'),
        ];
      } else if (zone.includes('paint') || zone.includes('rim')) {
        selectedDrills = [
          this._getDrill('ps_paint_attack'),
          this._getDrill('ps_form_shooting_close'),
          this._getDrill('ps_mid_range_mamba'),
        ];
      } else {
        selectedDrills = [
          this._getDrill('ps_mid_range_mamba'),
          this._getDrill('ps_paint_attack'),
          this._getDrill('ps_arc_elevation'),
        ];
      }
    }

    const totalMins = selectedDrills.reduce((s, d) => s + d.durationMinutes, 0);

    return {
      planId: `plan_${athlete.id}_${Date.now()}`,
      athleteId: athlete.id,
      generatedAt: new Date().toISOString(),
      rootCause,
      isFatigueDecay,
      fatigueScore,
      mechanicalFlareScore,
      primaryWeakZone,
      drills: selectedDrills,
      weeklyVolume: {
        totalSessions: 4,
        totalMinutes: totalMins * 4,
        recoveryDaysRequired: isFatigueDecay ? 2 : 1,
      },
      aiRationale: analysis.aiRationale,
      idolTargetId: idolId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };
  }

  public buildAIAdjustmentCard(
    plan: AdaptiveDrillPlan,
    prevPlan: AdaptiveDrillPlan | null,
    idolGapContext?: string,
  ): AIAdjustmentCard {
    const reasons: string[] = [];

    if (plan.isFatigueDecay && plan.fatigueScore) {
      reasons.push(`Fatiga acumulada detectada: puntuación ${plan.fatigueScore}/100 — se activa protocolo de acondicionamiento.`);
    }
    if (plan.mechanicalFlareScore && plan.mechanicalFlareScore > 20) {
      reasons.push(`Falla mecánica: desviación ${plan.mechanicalFlareScore}/100 — drill de pared + tiro de forma activados.`);
    }
    if (plan.primaryWeakZone) {
      reasons.push(`Zona débil identificada: ${plan.primaryWeakZone.replace(/_/g, ' ')} — volumen redirigido.`);
    }
    if (plan.rootCause === 'consistency_gap') {
      reasons.push('Alta variabilidad entre sesiones — se activa protocolo de consistencia bloqueada.');
    }

    const prevDrillIds = new Set(prevPlan?.drills.map(d => d.drillId) ?? []);
    const currDrillIds = new Set(plan.drills.map(d => d.drillId));
    const drillsAdded   = plan.drills.filter(d => !prevDrillIds.has(d.drillId)).map(d => d.name);
    const drillsRemoved = (prevPlan?.drills ?? []).filter(d => !currDrillIds.has(d.drillId)).map(d => d.name);

    return {
      triggerDate: plan.generatedAt,
      rootCause: plan.rootCause,
      isFatigueDecay: plan.isFatigueDecay,
      reasoning: reasons.length > 0 ? reasons : ['Plan generado a partir de tu historial de sesiones más recientes.'],
      drillsAdded,
      drillsRemoved,
      idolGapContext,
    };
  }

  private _getDrill(id: string): PureSweatDrill {
    return DRILL_LIBRARY.find(d => d.drillId === id) ?? DRILL_LIBRARY[0];
  }
}

export const rootCauseEngine = new RootCauseEngine();
