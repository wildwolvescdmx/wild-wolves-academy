/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 4: Central Nervous System — Central AI Brain
 * Longitudinal 15–30 Day Visible Delta, Readiness & Training Volume Adaptation
 */

export interface BaselineEvolutionDelta {
  athleteId: string;
  daysActive: number;
  verticalJumpInitialCm: number;
  verticalJumpCurrentCm: number;
  verticalJumpDeltaCm: number;
  shooting55InitialPct: number;
  shooting55CurrentPct: number;
  shooting55DeltaPct: number;
  evolutionSummaryES: string;
}

export class CentralBrainEngine {
  /**
   * Calculates scientific 15-30 day longitudinal results delta
   */
  public static calculateProgressDelta(
    initialTest: { jumpCm: number; shootingPct: number; date: Date },
    currentTest: { jumpCm: number; shootingPct: number; date: Date },
    athleteId: string
  ): BaselineEvolutionDelta {
    const elapsedMs = currentTest.date.getTime() - initialTest.date.getTime();
    const daysActive = Math.max(1, Math.round(elapsedMs / (1000 * 60 * 60 * 24)));

    const verticalJumpDeltaCm = Math.round((currentTest.jumpCm - initialTest.jumpCm) * 10) / 10;
    const shooting55DeltaPct = Math.round((currentTest.shootingPct - initialTest.shootingPct) * 10) / 10;

    const summaryES = `En ${daysActive} días de trabajo disciplinado: ${
      verticalJumpDeltaCm >= 0 ? `+${verticalJumpDeltaCm} cm de salto vertical` : `${verticalJumpDeltaCm} cm`
    } y ${
      shooting55DeltaPct >= 0 ? `+${shooting55DeltaPct}% de efectividad de tiro` : `${shooting55DeltaPct}%`
    }. Datos medidos y verificados con Visión IA.`;

    return {
      athleteId,
      daysActive,
      verticalJumpInitialCm: initialTest.jumpCm,
      verticalJumpCurrentCm: currentTest.jumpCm,
      verticalJumpDeltaCm,
      shooting55InitialPct: initialTest.shootingPct,
      shooting55CurrentPct: currentTest.shootingPct,
      shooting55DeltaPct,
      evolutionSummaryES: summaryES
    };
  }

  /**
   * Adapts the athlete's daily training prescription based on readiness, frequency, and environment
   */
  public static getAdaptedPrescription(
    frequency: 'daily_5_6' | 'twice_weekly_2',
    environment: 'home' | 'calisthenics' | 'gym',
    readinessScore: number // 1 to 10
  ): { focusES: string; intensityES: string; recommendationES: string } {
    if (readinessScore <= 4) {
      return {
        focusES: 'Recuperación Activa, Movilidad Articular y Trabajo de Muñeca',
        intensityES: 'Baja (20-30 min)',
        recommendationES: 'El cuerpo necesita descanso regenerativo. Cero saltos máximos hoy; enfócate en estiramientos y tiro estático a 1 metro.'
      };
    }

    if (frequency === 'twice_weekly_2') {
      return {
        focusES: `Carga Híbrida: Baloncesto Técnico + Físico (${environment === 'home' ? 'En Casa' : environment === 'gym' ? 'Gimnasio' : 'Calistenia'})`,
        intensityES: 'Media-Alta (45-60 min)',
        recommendationES: 'Como entrenas 2 días por semana, cada sesión debe combinar 25 min de fundamentos de tiro/bote y 20 min de potencia y estabilidad.'
      };
    }

    return {
      focusES: 'Bloque Integral de Alta Frecuencia (Diario 5-6x)',
      intensityES: 'Alta y Específica',
      recommendationES: 'Alterna días de alta aceleración con días de tiro técnico para mantener el sistema nervioso central fresco.'
    };
  }
}
