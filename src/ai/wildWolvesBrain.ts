import { AthleteProfile, Division } from '../types/wildwolves';

export interface DailyCheckInState {
  sorenessLevel: number; // 1-5
  sleepHours: number;    // 4-12
  energyLevel: number;   // 1-5
  notes?: string;
}

export interface WildWolvesBrainInsight {
  athleteId: string;
  athleteName: string;
  readinessScore: number;
  readinessStatus: 'OPTIMAL' | 'MODERATE' | 'REST_NEEDED';
  biomechanicsIndex: number;
  physicalTierName: string;
  topFlawTags: string[];
  recommendedDrills: string[];
  adaptiveHeadline: string;
  adaptiveSummary: string;
  weeklyWhatsAppUrl: string;
}

export function computeWildWolvesBrainUpdate(
  athlete: AthleteProfile,
  latestCheckIn?: DailyCheckInState | null
): WildWolvesBrainInsight {
  const soreness = latestCheckIn?.sorenessLevel ?? 2;
  const sleepHrs = latestCheckIn?.sleepHours ?? 8;
  const energy = latestCheckIn?.energyLevel ?? 4;

  // Readiness Calculation (0 - 100)
  let readinessScore = 80;
  if (sleepHrs >= 8) readinessScore += 10;
  else if (sleepHrs < 6) readinessScore -= 20;

  if (soreness > 3) readinessScore -= 20;
  else if (soreness <= 1) readinessScore += 10;

  if (energy >= 4) readinessScore += 10;
  else if (energy < 3) readinessScore -= 15;

  readinessScore = Math.max(10, Math.min(100, readinessScore));

  const readinessStatus: 'OPTIMAL' | 'MODERATE' | 'REST_NEEDED' =
    readinessScore >= 75 ? 'OPTIMAL' : readinessScore >= 45 ? 'MODERATE' : 'REST_NEEDED';

  const bioScore = athlete.biomechanicsScore || 78;

  // Flaws and Drills
  let topFlawTags: string[] = [];
  let recommendedDrills: string[] = [];

  if (bioScore < 70) {
    topFlawTags = ['Flexión Asimétrica', 'Codo Abierto', 'Guía Prematura'];
    recommendedDrills = ['One-Hand Form Shooting (1m)', 'Wall Shooting Alignment', 'Drop-Step Balance'];
  } else if (bioScore < 85) {
    topFlawTags = ['Dispersión en Fatiga', 'Muñequeo Incompleto'];
    recommendedDrills = ['55-Shot Combine', 'Spot-Up 3s con Salida Rápida', 'Catch & Shoot con Closeout'];
  } else {
    topFlawTags = ['Optimización de Arco', 'Tiempo de Release'];
    recommendedDrills = ['Pull-Up en Transición', 'Deep 3 Contest', 'Fadeaway Controlado'];
  }

  const physicalTierName =
    athlete.division === 'Femenil'
      ? 'Fase 3: Potencia & Rendimiento Femenil'
      : athlete.division === 'Juvenil'
      ? 'Fase 2: Fundamentos & Salto Explosivo'
      : 'Fase 4: Alta Competencia Carmen Serdán';

  const adaptiveHeadline =
    readinessStatus === 'OPTIMAL'
      ? `🐺 Lobo Listo para Batalla: Carga Óptima (${readinessScore}%)`
      : readinessStatus === 'MODERATE'
      ? `⚠️ Alerta de Sobrecarga Moderada: Monitorear Minutos (${readinessScore}%)`
      : `🛑 Recuperación Obligatoria: Fatiga y Dolor Detectados (${readinessScore}%)`;

  const adaptiveSummary =
    readinessStatus === 'OPTIMAL'
      ? `El sistema central Wild Wolves detecta biomecánica sólida (${bioScore}/100) y recuperación óptima. Se autoriza intensidad alta de entrenamiento y scrimmage.`
      : `Se recomienda reducir minutos de impacto y priorizar ejercicios de técnica de tiro estacionaria y estiramiento miofascial antes del próximo juego oficial.`;

  const genderLabel = athlete.dna?.gender === 'femenil' || athlete.division === 'Femenil' ? 'Rama Femenil' : 'Rama Varonil';

  // WhatsApp Report Generation
  const whatsappText = `*🐺 WILD WOLVES BASKETBALL ACADEMY — REPORTE SEMANAL CEREBRO IA*\n\n` +
    `🏀 *Atleta:* ${athlete.name} (#${athlete.jerseyNumber})\n` +
    `🏅 *Categoría:* ${athlete.division} (${genderLabel})\n` +
    `⚡ *Nivel Físico:* ${physicalTierName}\n` +
    `🎯 *Índice Biomecánico:* ${bioScore}/100\n` +
    `🔋 *Readiness / Energía:* ${readinessScore}% (${readinessStatus === 'OPTIMAL' ? 'ÓPTIMO' : readinessStatus === 'MODERATE' ? 'MODERADO' : 'DESCANSO REQUERIDO'})\n\n` +
    `🔍 *Aspectos en Corrección IA:* ${topFlawTags.join(', ')}\n` +
    `📋 *Drills Asignados:* ${recommendedDrills.join(' | ')}\n\n` +
    `📍 *Sede:* Cancha Carmen Serdán CDMX\n` +
    `🐺 _"El lobo no retrocede, domina la duela."_`;

  const weeklyWhatsAppUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return {
    athleteId: athlete.id,
    athleteName: athlete.name,
    readinessScore,
    readinessStatus,
    biomechanicsIndex: bioScore,
    physicalTierName,
    topFlawTags,
    recommendedDrills,
    adaptiveHeadline,
    adaptiveSummary,
    weeklyWhatsAppUrl,
  };
}
