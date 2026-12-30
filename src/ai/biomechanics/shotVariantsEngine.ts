/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 2: Musculoskeletal System — Shot Variants & Entreno vs. Partido Gap Engine
 * Evaluates Fundamentals + Creative/Streetball Variants & Two-Hand Push Shot Fix
 */

export type ShotVariantCategory = 'logical' | 'creative';

export interface ShotVariantDefinition {
  id: string;
  nameES: string;
  nameEN: string;
  category: ShotVariantCategory;
  descriptionES: string;
  recommendedReleaseAngleDeg: number;
}

export const ALL_SHOT_VARIANTS: ShotVariantDefinition[] = [
  // ─── LÓGICOS (FUNDAMENTOS) ──────────────────────────────────────────────
  {
    id: 'static_freethrow',
    nameES: 'Estático / Tiro Libre',
    nameEN: 'Catch & Shoot / Free Throw',
    category: 'logical',
    descriptionES: 'Pies plantados, alineación codo-rodilla-aro, ritmo fluido de 1 o 2 tiempos.',
    recommendedReleaseAngleDeg: 52
  },
  {
    id: 'jump_shot_classic',
    nameES: 'Suspensión Clásica',
    nameEN: 'Classic Jump Shot',
    category: 'logical',
    descriptionES: 'Elevación vertical equilibrada, liberación en el punto más alto del salto.',
    recommendedReleaseAngleDeg: 50
  },
  {
    id: 'layup_classic',
    nameES: 'Entrada / Colada Clásica',
    nameEN: 'Classic Overhand/Underhand Layup',
    category: 'logical',
    descriptionES: 'Ataque vertical con protección de balón y uso óptimo del cuadro del tablero.',
    recommendedReleaseAngleDeg: 58
  },
  {
    id: 'floater',
    nameES: 'Flotadora / Bomba',
    nameEN: 'Floater / Tear Drop',
    category: 'logical',
    descriptionES: 'Lanzamiento suave con arco alto para superar pivots más altos en la pintura.',
    recommendedReleaseAngleDeg: 62
  },
  {
    id: 'pullup_off_dribble',
    nameES: 'Tiro Tras Bote / Pull-Up',
    nameEN: 'Pull-Up Off the Dribble',
    category: 'logical',
    descriptionES: 'Frenado instantáneo de carrera en 1-2 tiempos y elevación controlada.',
    recommendedReleaseAngleDeg: 51
  },

  // ─── CREATIVOS / ADAPTATIVOS (STREETBALL / MATCH SPEED) ───────────────────
  {
    id: 'fadeaway',
    nameES: 'Tiro Hacia Atrás / Fadeaway',
    nameEN: 'Fadeaway Jump Shot',
    category: 'creative',
    descriptionES: 'Separación del defensor inclinando el torso hacia atrás manteniendo el arco.',
    recommendedReleaseAngleDeg: 55
  },
  {
    id: 'stepback',
    nameES: 'Paso Atrás / Stepback',
    nameEN: 'Stepback / Side-Step Jumper',
    category: 'creative',
    descriptionES: 'Creación rápida de espacio lateral o hacia atrás tras finta de penetración.',
    recommendedReleaseAngleDeg: 53
  },
  {
    id: 'wrong_foot_layup',
    nameES: 'Colada a Pie Cambiado / Cuchara',
    nameEN: 'Wrong-Foot Scoop Layup',
    category: 'creative',
    descriptionES: 'Despegue con el pie no tradicional para engañar el timing del tapón rival.',
    recommendedReleaseAngleDeg: 60
  },
  {
    id: 'off_balance_runner',
    nameES: 'Tiro a Una Pierna / Desbalanceado',
    nameEN: 'One-Leg Off-Balance Runner',
    category: 'creative',
    descriptionES: 'Liberación a la carrera a un pie bajo presión de reloj o contacto físico.',
    recommendedReleaseAngleDeg: 58
  },
  {
    id: 'rainbow_arc',
    nameES: 'Arco Arcoíris / Rainbow Arc',
    nameEN: 'High Rainbow Arc Shot',
    category: 'creative',
    descriptionES: 'Ángulo extremo de entrada vertical (>58°) para minimizar el rebote en aro.',
    recommendedReleaseAngleDeg: 64
  }
];

export interface ShotSessionExecutionReport {
  athleteId: string;
  sessionType: 'training' | 'game';
  totalShots: number;
  makes: number;
  accuracyPct: number;
  dominantVariant: string;
  twoHandPushDetected: boolean;
  biomechanicsFeedbackES: string;
  concreteFixES: string;
}

export class ShotVariantsEngine {
  /**
   * Two-Hand Push Shot / Thumb Flick Detector
   * Evaluates if non-dominant thumb/hand pushes the ball during release
   */
  public static detectTwoHandPush(
    shootingWrist: { x: number; y: number },
    guideWrist: { x: number; y: number },
    shootingElbowAngleDeg: number
  ): { isPushShot: boolean; feedbackES: string; fixStepsES: string[] } {
    const wristDistance = Math.hypot(shootingWrist.x - guideWrist.x, shootingWrist.y - guideWrist.y);
    const isPushShot = wristDistance < 0.08 && shootingElbowAngleDeg < 140;

    return {
      isPushShot,
      feedbackES: isPushShot
        ? '⚠️ Se detectó empuje con ambas manos (Thumb Flick). Tu mano de apoyo está alterando la rotación natural del balón.'
        : '✅ Excelente liberación a 1 mano. Mano guía pasiva protegiendo el balón.',
      fixStepsES: [
        'Paso 1 (Tiro a 1 Mano): Realiza 15 tiros a 1 metro del aro solo con la mano hábil.',
        'Paso 2 (Mano Espejo): Apoya la mano guía plana sin que el pulgar empuje.',
        'Paso 3 (Pinza de Moneda): Sujeta una moneda imaginaria entre índice y pulgar de la mano guía.'
      ]
    };
  }

  /**
   * Evaluates the Entreno vs. Partido Gap
   * If training accuracy is 60% and match is 35%, diagnoses decision-making & pressure drop
   */
  public static calculateTrainingVsGameGap(
    trainingPct: number,
    gamePct: number
  ): { gapPct: number; diagnosisES: string; recommendationES: string } {
    const gapPct = Math.round((trainingPct - gamePct) * 10) / 10;
    
    let diagnosisES = '';
    let recommendationES = '';

    if (gapPct <= 10) {
      diagnosisES = '🔥 Consistencia de Élite: Tu tiro en partido es casi idéntico a tu práctica.';
      recommendationES = 'Aumenta el volumen de tiros tras bote y tiros con defensor cerrado.';
    } else if (gapPct <= 22) {
      diagnosisES = `⚡ Brecha Moderada (-${gapPct}% en partido): La fatiga o el ritmo de juego aceleran tu mecánica.`;
      recommendationES = 'Entrena siempre a ritmo de partido: carreras cortas previas a cada tiro y reloj de 3 segundos.';
    } else {
      diagnosisES = `⚠️ Brecha Crítica (-${gapPct}% en partido): En entrenamiento tiras con tiempo, pero en partido dudas o cambias la velocidad de despegue.`;
      recommendationES = 'Dedica 20 minutos a drills de Neuro-Básquet con estímulos auditivos y visuales imprevistos antes de tirar.';
    }

    return { gapPct, diagnosisES, recommendationES };
  }
}
