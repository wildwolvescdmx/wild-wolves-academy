// ============================================================
// Wild Wolves CDMX — Shot Physics & Biomechanics Engine
// FIBA / NBA Standard Ballistics & Trajectory Solver
// Headquarters: Deportivo Carmen Serdán, CDMX
// ============================================================

import {
  CourtClickCoordinate,
  CourtZoneId,
  DefensivePressureLevel,
  ShotPhysicsResult,
  ShotTrajectoryPoint,
  BiomechanicalCues4Pillars,
  AthleteDNA
} from '../types/wildwolves';

// ─── Official FIBA / NBA Constants ───────────────────────────
export const SHOT_CONSTANTS = {
  GRAVITY_M_S2: 9.80665,
  /** Official rim height above court surface (m) */
  RIM_HEIGHT_M: 3.05,
  /** Official rim inner diameter (cm) - 18 inches */
  RIM_DIAMETER_CM: 45.7,
  /** Official rim radius (m) */
  RIM_RADIUS_M: 0.2285,
  /** Backboard width (m) */
  BACKBOARD_WIDTH_M: 1.80,
  /** Backboard height (m) */
  BACKBOARD_HEIGHT_M: 1.05,
  /** Inner target square width (m) */
  BACKBOARD_INNER_SQUARE_WIDTH_M: 0.59,
  /** Inner target square height (m) */
  BACKBOARD_INNER_SQUARE_HEIGHT_M: 0.45,
  /** Bottom edge of inner target square above court surface (m) */
  BACKBOARD_INNER_SQUARE_BOTTOM_M: 2.90,
  /** Center of rim horizontal offset from backboard surface (m) */
  RIM_CENTER_FROM_BACKBOARD_M: 0.375,
  /** Distance from backboard to court baseline (m) */
  BACKBOARD_OFFSET_FROM_BASELINE_M: 1.20,
  /** Official basketball diameter size #7 (cm) - Varonil standard */
  BALL_DIAMETER_CM_7: 24.2,
  /** Official basketball diameter size #6 (cm) - Femenil / U12 standard */
  BALL_DIAMETER_CM_6: 23.0,
  /** Backboard specular restitution coefficient */
  BACKBOARD_RESTITUTION_COEFF: 0.76,
  /** Sweet spot displacement behind rim center for clean swish (m) */
  SWISH_SWEET_SPOT_OFFSET_M: 0.05
} as const;

// ─── Court Zone Default Distances & Angles ───────────────────
export const ZONE_PHYSICS_PRESETS: Record<
  CourtZoneId,
  { distanceM: number; angleDeg: number; description: string }
> = {
  paint: { distanceM: 2.1, angleDeg: 90, description: 'Pintura / Flotadora corta' },
  restricted_rim: { distanceM: 1.2, angleDeg: 90, description: 'Área restringida / Dejadita' },
  short_corner_left: { distanceM: 3.6, angleDeg: 25, description: 'Esquina corta izquierda (Tiro de esquina corto)' },
  short_corner_right: { distanceM: 3.6, angleDeg: 155, description: 'Esquina corta derecha' },
  elbow_left: { distanceM: 4.5, angleDeg: 55, description: 'Codo izquierdo / Poste alto' },
  elbow_right: { distanceM: 4.5, angleDeg: 125, description: 'Codo derecho / Poste alto' },
  mid_center: { distanceM: 4.8, angleDeg: 90, description: 'Tiro libre frontal / Media distancia' },
  mid_left: { distanceM: 4.4, angleDeg: 45, description: 'Media distancia ala izquierda' },
  mid_right: { distanceM: 4.4, angleDeg: 135, description: 'Media distancia ala derecha' },
  three_corner_left: { distanceM: 6.6, angleDeg: 10, description: 'Triple de esquina izquierda (6.60m)' },
  three_wing_left: { distanceM: 6.75, angleDeg: 45, description: 'Triple 45° ala izquierda' },
  three_top_key: { distanceM: 6.75, angleDeg: 90, description: 'Triple frontal / Cabeza de la llave' },
  three_wing_right: { distanceM: 6.75, angleDeg: 135, description: 'Triple 45° ala derecha' },
  three_corner_right: { distanceM: 6.6, angleDeg: 170, description: 'Triple de esquina derecha (6.60m)' },
  spot_corner_left: { distanceM: 6.6, angleDeg: 10, description: 'Triple de esquina izquierda' },
  spot_wing_left: { distanceM: 6.75, angleDeg: 45, description: 'Triple ala izquierda' },
  spot_top_key: { distanceM: 6.75, angleDeg: 90, description: 'Triple frontal' },
  spot_wing_right: { distanceM: 6.75, angleDeg: 135, description: 'Triple ala derecha' },
  spot_corner_right: { distanceM: 6.6, angleDeg: 170, description: 'Triple de esquina derecha' }
};

// ─── Helper Functions ─────────────────────────────────────────
function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Calculates optimal release angle in degrees for given distance and release height.
 */
export function calculateIdealReleaseAngleDeg(distanceM: number, releaseHeightM: number = 2.15): number {
  const deltaH = SHOT_CONSTANTS.RIM_HEIGHT_M - releaseHeightM;
  const d = Math.max(0.8, Math.min(12.0, distanceM));
  const minEnergyAngleRad = 0.5 * (Math.atan(deltaH / d) + Math.PI / 2);
  let optimalAngleDeg = radToDeg(minEnergyAngleRad);

  if (d <= 3.0) {
    optimalAngleDeg = Math.max(52.0, Math.min(58.0, optimalAngleDeg + 3.0));
  } else if (d <= 5.5) {
    optimalAngleDeg = Math.max(49.0, Math.min(54.0, optimalAngleDeg + 1.5));
  } else {
    optimalAngleDeg = Math.max(47.0, Math.min(52.0, optimalAngleDeg));
  }

  return Math.round(optimalAngleDeg);
}

/**
 * Resolves athlete height in meters, defaulting to 1.70m if missing.
 */
export function resolveShooterHeightM(dna?: Partial<AthleteDNA>, profileHeightCm?: number): number {
  if (dna?.heightCm && dna.heightCm >= 120 && dna.heightCm <= 230) {
    return dna.heightCm / 100;
  }
  if (profileHeightCm && profileHeightCm >= 120 && profileHeightCm <= 230) {
    return profileHeightCm / 100;
  }
  return 1.70;
}

/**
 * Estimates physical release point height based on athlete standing reach & elevation.
 * Standard basketball shot release occurs around height * 1.18 + vertical jump lift (~0.15m - 0.30m).
 */
export function calculateReleaseHeightM(
  athleteHeightM: number,
  standingReachCm?: number,
  isJumpShot: boolean = true
): number {
  if (standingReachCm && standingReachCm > 160) {
    const reachM = standingReachCm / 100;
    // Release happens with arm extended up + ball flick + jump elevation
    return reachM + (isJumpShot ? 0.22 : 0.08);
  }
  // Standard biomechanical formula based on stature:
  const baseRelease = athleteHeightM * 1.15;
  const jumpLift = isJumpShot ? 0.20 : 0.05;
  return Number((baseRelease + jumpLift).toFixed(2));
}

// ─── 4-Pillar Biomechanical Cue Generator ────────────────────
export function generateBiomechanicalCues(
  distanceM: number,
  playerHeightM: number,
  optimalAngleDeg: number,
  matchup: DefensivePressureLevel,
  isBankShot: boolean
): BiomechanicalCues4Pillars {
  // Pillar 1: Base & Dip
  let p1 = '';
  if (distanceM <= 3.0) {
    p1 =
      'Base compacta: Pies al ancho de hombros con pie de tiro 10 cm adelantado. Dip corto y controlado en cadera; aprovecha la cercanía para un despegue vertical inmediato.';
  } else if (distanceM <= 5.5) {
    p1 =
      'Base elástica de media distancia: Flexión de rodillas a 60°-70° (dip fluido a la altura de la cintura). Pies apuntando 10° a la izquierda del aro para alinear el hombro derecho con la canasta.';
  } else {
    p1 =
      'Base profunda de triple: Dip completo sincronizado con el descenso del balón bajo el ombligo. Máxima transferencia de energía desde el suelo para generar alcance sin descompensar la parábola.';
  }

  // Pillar 2: Set Point & Elbow
  let p2 = '';
  if (matchup === 'chaparrito_vs_alto') {
    p2 =
      'Set Point Alto Protector: Eleva el set point ligeramente por encima de la frente para librar la envergadura del defensor alto. Codo de tiro cerrado a 90° apuntando directo al aro.';
  } else if (matchup === 'alto_vs_chaparrito') {
    p2 =
      'Set Point Dominante: Mantén el balón a la altura de la ceja derecha con visibilidad panorámica total. Tu ventaja de estatura te permite lanzar sin alteración mecánica.';
  } else {
    p2 =
      'Set Point Clásico Wild Wolves: Codo en "L" estricta a 90° debajo del balón. Visión clara al aro por debajo del balón antes de iniciar la extensión ascendente.';
  }

  // Pillar 3: Release & Apex
  let p3 = '';
  if (isBankShot) {
    p3 = `Extensión balística hacia el cuadro interior: Ángulo de salida óptimo de ${optimalAngleDeg.toFixed(1)}°. Quiebre de muñeca suave hacia la esquina superior del rectángulo para frenar el impacto en acrílico.`;
  } else if (matchup === 'chaparrito_vs_alto') {
    p3 = `Liberación de Arco Elevado (${optimalAngleDeg.toFixed(1)}°): Salto vertical con liberación rápida en el punto más alto del salto. Quiebre de muñeca terminal ("cuello de ganso") con backspin pronunciado.`;
  } else {
    p3 = `Extensión terminal fluida: Arco calculado en ${optimalAngleDeg.toFixed(1)}°. Dedos índice y medio son los últimos en despedir el balón para imprimir 2.5 revoluciones de backspin por segundo.`;
  }

  // Pillar 4: Follow-Through & Balance
  let p4 = '';
  if (matchup === 'chaparrito_vs_alto') {
    p4 =
      'Aterrizaje en 10 dedos con balance neutro: Cae exactamente en el mismo punto de despegue absorbiendo en flexión elástica para evitar invasiones del defensor. Sostén el brazo arriba hasta el sonido de la red.';
  } else if (distanceM > 6.0) {
    p4 =
      'Sweep and Sway natural: Ligero avance natural de 10-15 cm en el aterrizaje con hombros ligeramente relajados hacia atrás para mantener la trayectoria en línea recta hacia la canasta.';
  } else {
    p4 =
      'Aterrizaje silencioso punta-planta-talón: Mano de apoyo (guía) se mantiene neutra sin empujar. Brazo de tiro completamente extendido como un reflector apuntando al centro del aro.';
  }

  return {
    pillar1BaseDip: p1,
    pillar2ElbowSetPoint: p2,
    pillar3ReleaseApex: p3,
    pillar4FollowThroughBalance: p4
  };
}

// ─── Physics Solver Core ─────────────────────────────────────
export interface ShotPhysicsOptions {
  coordinate: CourtClickCoordinate;
  dna?: AthleteDNA;
  athleteHeightCm?: number;
  matchup?: DefensivePressureLevel;
  forceBankShot?: boolean;
}

/**
 * High-precision FIBA ballistics solver calculating optimal trajectory,
 * rim aperture, backboard bounce parameters, and biomechanical cues.
 */
export function solveShotPhysics(options: ShotPhysicsOptions): ShotPhysicsResult {
  const { coordinate, dna, athleteHeightCm, matchup = 'sin_marca', forceBankShot } = options;

  // 1. Resolve distance and angle to rim
  let d = coordinate.distanceToRimM;
  let azimuthDeg = coordinate.angleDeg;

  if (d === undefined || isNaN(d)) {
    if (coordinate.sectorId && ZONE_PHYSICS_PRESETS[coordinate.sectorId]) {
      const preset = ZONE_PHYSICS_PRESETS[coordinate.sectorId];
      d = preset.distanceM;
      azimuthDeg = preset.angleDeg;
    } else {
      // Calculate from court x, y
      d = Math.sqrt(coordinate.x * coordinate.x + coordinate.y * coordinate.y);
      azimuthDeg = radToDeg(Math.atan2(Math.abs(coordinate.y), Math.abs(coordinate.x)));
    }
  }

  // Clamp distance to minimum 0.8m and maximum 12m
  d = Math.max(0.8, Math.min(12.0, d));
  if (azimuthDeg === undefined || isNaN(azimuthDeg)) {
    azimuthDeg = 90; // Default frontal shot
  }

  // 2. Athlete release height
  const athleteHeightM = resolveShooterHeightM(dna, athleteHeightCm);
  let releaseHeightM = calculateReleaseHeightM(athleteHeightM, dna?.standingReachCm, true);

  // 3. Matchup adjustments
  let matchupAngleAdjustment = 0;
  if (matchup === 'chaparrito_vs_alto') {
    // Defender is +20cm taller: elevate arc to prevent contest
    matchupAngleAdjustment = 4.5;
    releaseHeightM += 0.05; // Maximum jump reach
  } else if (matchup === 'alto_vs_chaparrito') {
    // Defender is -20cm shorter: lower contest risk, crisper direct arc
    matchupAngleAdjustment = -1.5;
    releaseHeightM += 0.12; // Free release over contest
  } else if (matchup === 'defensor_igual') {
    matchupAngleAdjustment = 1.5;
  }

  // 4. Target specs
  const g = SHOT_CONSTANTS.GRAVITY_M_S2;
  const rimHeightM = SHOT_CONSTANTS.RIM_HEIGHT_M;
  const deltaH = rimHeightM - releaseHeightM;

  // 5. Bank shot viability assessment
  // Bank shot works best at 2.0m - 4.8m and angle between 15° and 65° from backboard
  const isAngleViableForBank = (azimuthDeg >= 15 && azimuthDeg <= 65) || (azimuthDeg >= 115 && azimuthDeg <= 165);
  const isDistanceViableForBank = d >= 1.5 && d <= 5.2;
  const isBankShotPossible = forceBankShot ?? (isAngleViableForBank && isDistanceViableForBank);

  // 6. Optimal Release Angle Calculation
  // Minimum energy angle formula: theta_min = 0.5 * (atan(deltaH / d) + pi/2)
  const minEnergyAngleRad = 0.5 * (Math.atan(deltaH / d) + Math.PI / 2);
  let optimalAngleDeg = radToDeg(minEnergyAngleRad) + matchupAngleAdjustment;

  // Real basketball constraint: entry angle should ideally be 44°-47°
  // For standard shots, optimal release angle usually ranges from 48° to 54°
  if (d <= 3.0) {
    optimalAngleDeg = Math.max(52.0, Math.min(58.0, optimalAngleDeg + 3.0));
  } else if (d <= 5.5) {
    optimalAngleDeg = Math.max(49.0, Math.min(54.0, optimalAngleDeg + 1.5));
  } else {
    // 3-point range
    optimalAngleDeg = Math.max(47.0, Math.min(52.0, optimalAngleDeg));
  }

  if (isBankShotPossible) {
    optimalAngleDeg += 2.0; // Slightly higher trajectory to hit upper inner square
  }

  const thetaRad = degToRad(optimalAngleDeg);

  // 7. Calculate required initial velocity (v0)
  // deltaH = d * tan(theta) - (g * d^2) / (2 * v0^2 * cos^2(theta))
  // v0 = sqrt( (g * d^2) / (2 * cos^2(theta) * (d * tan(theta) - deltaH)) )
  const cosTheta = Math.cos(thetaRad);
  const tanTheta = Math.tan(thetaRad);
  const denominator = 2 * cosTheta * cosTheta * (d * tanTheta - deltaH);

  let v0 = 7.0; // safe fallback
  if (denominator > 0) {
    v0 = Math.sqrt((g * d * d) / denominator);
  }

  // 8. Flight Time, Velocity Components & Entry Angle
  const vx = v0 * cosTheta;
  const vyInitial = v0 * Math.sin(thetaRad);
  const flightTimeSec = d / vx;

  // Vertical velocity at rim
  const vyAtRim = vyInitial - g * flightTimeSec;
  const entryAngleRad = Math.atan(Math.abs(vyAtRim) / vx);
  const entryAngleDeg = Number(radToDeg(entryAngleRad).toFixed(1));

  // 9. Useful Rim Aperture (Diameter)
  // D_useful = D_rim * sin(entryAngle)
  const usefulRimDiameterCm = Number(
    (SHOT_CONSTANTS.RIM_DIAMETER_CM * Math.sin(entryAngleRad)).toFixed(1)
  );

  // 10. Apex (Maximum Trajectory Height)
  const timeToApex = vyInitial / g;
  const apexHeightM = Number(
    (releaseHeightM + (vyInitial * vyInitial) / (2 * g)).toFixed(2)
  );

  // 11. Optimal Backspin (Revolutions per second)
  // Around 2.0 to 2.8 rev/sec depending on distance
  const backspinRevPerSec = Number((1.8 + (d / 7.5) * 0.9).toFixed(1));

  // 12. Trajectory Parabola Points (Optimal)
  const trajectoryCurve: ShotTrajectoryPoint[] = [];
  const sampleSteps = 35;
  for (let i = 0; i <= sampleSteps; i++) {
    const t = (flightTimeSec * i) / sampleSteps;
    const x = Number((vx * t).toFixed(3));
    const y = Number((releaseHeightM + vyInitial * t - 0.5 * g * t * t).toFixed(3));
    trajectoryCurve.push({ x, y, t: Number(t.toFixed(3)) });
  }

  // 13. Sub-Optimal Comparison: Flat Shot Trajectory (e.g. 36°-38°)
  const flatTrajectoryCurve: ShotTrajectoryPoint[] = [];
  const flatAngleDeg = Math.min(38.0, optimalAngleDeg - 12.0);
  const flatThetaRad = degToRad(flatAngleDeg);
  const flatCos = Math.cos(flatThetaRad);
  const flatTan = Math.tan(flatThetaRad);
  const flatDenom = 2 * flatCos * flatCos * (d * flatTan - deltaH);
  if (flatDenom > 0) {
    const flatV0 = Math.sqrt((g * d * d) / flatDenom);
    const flatVx = flatV0 * flatCos;
    const flatVyInitial = flatV0 * Math.sin(flatThetaRad);
    const flatFlightTime = d / flatVx;

    for (let i = 0; i <= sampleSteps; i++) {
      const t = (flatFlightTime * i) / sampleSteps;
      const x = Number((flatVx * t).toFixed(3));
      const y = Number((releaseHeightM + flatVyInitial * t - 0.5 * g * t * t).toFixed(3));
      flatTrajectoryCurve.push({ x, y, t: Number(t.toFixed(3)) });
    }
  }

  // 14. Bank Target Point
  let bankTargetPoint: ShotPhysicsResult['bankTargetPoint'];
  if (isBankShotPossible) {
    const isRightWing = azimuthDeg > 90;
    const targetX = isRightWing ? 0.25 : -0.25;
    const targetZ = Number((SHOT_CONSTANTS.BACKBOARD_INNER_SQUARE_BOTTOM_M + 0.30).toFixed(2));
    const sideName = isRightWing ? 'derecha' : 'izquierda';

    bankTargetPoint = {
      x: targetX,
      y: 0,
      z: targetZ,
      description: `Esquina superior ${sideName} del cuadro interior (altura ~${targetZ}m). Impacto con restitución e=0.76 para rebote al aro.`
    };
  }

  // 15. Biomechanical Cues
  const biomechanicalCues = generateBiomechanicalCues(
    d,
    athleteHeightM,
    optimalAngleDeg,
    matchup,
    isBankShotPossible
  );

  return {
    optimalAngleDeg: Number(optimalAngleDeg.toFixed(1)),
    entryAngleDeg,
    usefulRimDiameterCm,
    backspinRevPerSec,
    apexHeightM,
    flightTimeSec: Number(flightTimeSec.toFixed(2)),
    isBankShotPossible,
    bankTargetPoint,
    trajectoryCurve,
    flatTrajectoryCurve,
    biomechanicalCues,
    releaseSpeedMps: Number(v0.toFixed(2)),
    releaseHeightM,
    distanceToRimM: Number(d.toFixed(2))
  };
}
