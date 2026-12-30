// ============================================================
// Wild Wolves CDMX — Core Type Contracts
// STAGE 0 LOCKED — All interfaces below are canonical.
// Downstream agents must NOT redefine these; import from here.
// ============================================================

// ─── Primitives ──────────────────────────────────────────────
export type Division = 'Juvenil' | 'Varonil' | 'Femenil';
export type Position = 'Base' | 'Escolta' | 'Alero' | 'Ala-Pívot' | 'Pívot';
export type DominantHand = 'Derecha' | 'Izquierda' | 'Ambidiestro';

// ─── Court Zones (14-zone canonical model) ───────────────────
/**
 * Court zone IDs used across the entire platform.
 *
 * Two naming conventions coexist:
 *  - `spot_*`   → Supabase DB column names (canonical for persistence)
 *  - `three_*`  → CV / display layer names (used in courtCVMath, store, components)
 *
 * Both are valid `CourtZoneId` values. Use `ZONE_ALIAS_MAP` to convert
 * `three_*` → `spot_*` when writing to the database.
 */
export type CourtZoneId =
  | 'paint'
  | 'restricted_rim'
  | 'short_corner_left'
  | 'short_corner_right'
  | 'elbow_left'
  | 'elbow_right'
  | 'mid_center'
  | 'mid_left'
  | 'mid_right'
  // CV / display zone IDs (three_* naming — used in courtCVMath, store, UI components)
  | 'three_corner_left'
  | 'three_wing_left'
  | 'three_top_key'
  | 'three_wing_right'
  | 'three_corner_right'
  // DB canonical 3-point zone columns (spot_* naming matches Supabase schema)
  | 'spot_corner_left'
  | 'spot_wing_left'
  | 'spot_top_key'
  | 'spot_wing_right'
  | 'spot_corner_right';

/** Backward-compatible alias map: legacy three_* → canonical spot_* */
export const ZONE_ALIAS_MAP: Record<string, CourtZoneId> = {
  three_corner_left: 'spot_corner_left',
  three_wing_left:   'spot_wing_left',
  three_top_key:     'spot_top_key',
  three_top:         'spot_top_key',
  three_wing_right:  'spot_wing_right',
  three_corner_right:'spot_corner_right',
} as const;

// ─── Zone Shot Stat ───────────────────────────────────────────
export interface ZoneShotStat {
  makes: number;
  attempts: number;
}

/** Full 14-zone stat map (canonical spot_* keys). */
export type Zone14Stats = Record<CourtZoneId, ZoneShotStat>;

// ─── Career Stats ─────────────────────────────────────────────
export interface PlayerCareerStats {
  fgPct: number;             // TC% (0-100)
  efgPct: number;            // eFG% (0-100)
  threePtPct: number;        // 3P% (0-100)
  ppg: number;               // Points per game
  rpg: number;               // Rebounds per game
  apg: number;               // Assists per game
  spg?: number;              // Steals per game (optional — not in all legacy records)
  bpg?: number;              // Blocks per game (optional — not in all legacy records)
  totalShotsMade: number;
  totalShotsAttempted: number;
  gamesPlayed?: number;      // Optional — computed from attendance when available
}

// ─── Athlete Profile (canonical, extends legacy PlayerProfile) ─
/**
 * Full canonical athlete record. Replaces the legacy `PlayerProfile`.
 * Legacy consumers may cast PlayerProfile → AthleteProfile.
 */
export interface AthleteProfile {
  id: string;
  supabaseUserId?: string;     // auth.users.id if the athlete has an account
  name: string;
  jerseyNumber: number;
  division: Division;
  position: Position;
  heightCm: number;
  weightKg: number;
  dominantHand: DominantHand;
  careerStats: PlayerCareerStats;
  biomechanicsScore: number;   // 0-100 composite (CV-computed)
  idolId?: IdolId;             // which NBA idol benchmark this athlete tracks
  avatarUrl?: string;
  status?: 'active' | 'injured' | 'inactive' | 'trial';
  activationCode?: string;
  subscriptionTier?: 'free' | 'pro' | 'elite';
  birthDate?: string;          // ISO YYYY-MM-DD
  guardianPhone?: string;
  notes?: string;
  createdAt?: string;          // ISO timestamp
  updatedAt?: string;
  dna?: AthleteDNA;
}

// ─── Athlete DNA (Physical & Training Biotype) ───────────────
export type AthleteDNAGender = 'varonil' | 'femenil';
export type AthleteDNAAgeGroup = '10-12' | '13-15' | '16-18' | '19+';
export type AthleteDNABallSize = 6 | 7;
export type AthleteDNATrainingEnvironment = 'calistenia' | 'gimnasio' | 'hibrido';

/** Official 9-tier physical progression hierarchy */
export type PhysicalTierLevel =
  | 'nivel_0'
  | 'iniciacion'
  | 'basico'
  | 'intermedio'
  | 'avanzado'
  | 'experto'
  | 'militar'
  | 'elite_pro'
  | 'ultra_instinto';

/** Expanded fitness level type supporting all 9 official tiers plus backward-compatible aliases */
export type AthleteDNAFitnessLevel =
  | PhysicalTierLevel
  | 'base'
  | 'competitivo'
  | 'elite';

export type AthleteDNADailyHours = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface AthleteDNA {
  gender: 'varonil' | 'femenil';
  age: number;
  ageGroup: '10-12' | '13-15' | '16-18' | '19+';
  ballSize: 6 | 7;
  position: Position;
  trainingEnvironment: 'calistenia' | 'gimnasio' | 'hibrido';
  fitnessLevel: AthleteDNAFitnessLevel;
  dailyHours: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  favoriteIdolId: string;
  subscriptionTier: 'free' | 'pro';
  freeAiTrialsRemaining: number;
  heightCm?: number;             // default 170, range 140-210
  standingReachCm?: number;     // optional reach in cm
}

/**
 * Helper to auto-derive age group and official FIBA ball size.
 * - Ball #6: All Femenil divisions OR any athlete age <= 12.
 * - Ball #7: Varonil athletes age >= 13.
 */
export function deriveAthleteDNAProps(
  gender: 'varonil' | 'femenil',
  age: number
): { ageGroup: '10-12' | '13-15' | '16-18' | '19+'; ballSize: 6 | 7 } {
  let ageGroup: '10-12' | '13-15' | '16-18' | '19+';
  if (age <= 12) {
    ageGroup = '10-12';
  } else if (age <= 15) {
    ageGroup = '13-15';
  } else if (age <= 18) {
    ageGroup = '16-18';
  } else {
    ageGroup = '19+';
  }

  const ballSize: 6 | 7 = (gender === 'femenil' || age <= 12) ? 6 : 7;
  return { ageGroup, ballSize };
}

/** Legacy alias kept for backward compatibility with existing components. */
export type PlayerProfile = AthleteProfile;

// ─── Shooting Session ─────────────────────────────────────────
export interface ShootingSession {
  id: string;
  /** @deprecated Use athleteId — kept for legacy queue payloads */
  playerId?: string;
  /** Canonical athlete ID. Required for new sessions; legacy sessions may only have playerId */
  athleteId?: string;
  date: string;                // ISO date YYYY-MM-DD
  /** 14-zone map using canonical spot_* keys */
  zoneStats: Zone14Stats;
  totalMade: number;
  totalAttempted: number;
  /** Official protocol totals (optional — set when a full 55-shot test is logged) */
  officialProtocol?: {
    ftMade: number;             // Free throws (10)
    ftAttempted: number;
    midMade: number;            // Mid-range (20)
    midAttempted: number;
    threeMade: number;          // 3-pointers (25)
    threeAttempted: number;
  };
  biomechanicsNotes?: string;
  biomechanicsFeedback?: {
    kneeBend: 'Óptima' | 'Insuficiente' | 'Excesiva';
    elbowAlignment: 'Alineado 90°' | 'Codo Abierto' | 'Codo Cerrado';
    releaseHeight: 'Punto Más Alto' | 'Lanzamiento Prematuro' | 'Arco Bajo';
    stability: 'Balance Estable' | 'Desbalance Lateral' | 'Caída Adelante';
  };
  biomechanicsFrames?: BiomechanicsFrame[];
  sessionType?: 'official' | 'practice' | 'evaluation';
  coachId?: string;
  venueId?: string;
}

// ─── Biomechanics Frame ───────────────────────────────────────
/**
 * Single frame of biomechanics analysis from CV pipeline.
 * Captured per-shot or per-interval during a shooting session.
 */
export interface BiomechanicsFrame {
  frameIndex: number;         // 0-based frame number within the shot clip
  timestampMs: number;        // milliseconds from shot start
  kneeAngleDeg: number;       // knee flexion angle in degrees (bilateral average)
  elbowAngleDeg: number;      // shooting elbow angle at release (degrees)
  releaseHeightRatio: number; // release point / athlete height, normalized 0-1
  balance: number;            // lateral balance score 0-100 (100 = perfect center)
  hipRotationDeg?: number;
  shoulderAlignmentDeg?: number;
  wristSnapScore?: number;    // 0-100 wrist snap quality metric
  confidence: number;         // CV model confidence for this frame 0-1
}

// ─── Idol Benchmark Profiles ──────────────────────────────────
export type IdolId =
  | 'curry'
  | 'lillard'
  | 'thompson'
  | 'booker'
  | 'tatum'
  | 'durant'
  | 'jokic'
  | 'wembanyama'
  | 'clark'
  | 'wilson'
  | 'ionescu'
  | 'stewart';

/** Per-zone benchmark: makes/attempts representing the idol's career tendencies */
export type IdolZoneSplit = Record<CourtZoneId, ZoneShotStat>;

/**
 * Full idol benchmark profile.
 * Division normalizers scale the elite benchmark down to age-appropriate targets.
 */
export interface IdolBenchmarkProfile {
  id: IdolId;
  name: string;              // Display name e.g. "Stephen Curry"
  position: Position;
  /** Raw NBA career zone splits (14-zone model) */
  zoneSplits: IdolZoneSplit;
  /** Overall career shooting percentages */
  careerPct: {
    fg: number;              // FG% 0-100
    threePt: number;         // 3P% 0-100
    ft: number;              // FT% 0-100
  };
  /** Strength zone — the zone this idol is most elite at */
  signatureZone: CourtZoneId;
  /**
   * Division normalizers: multiply idol's zone makes by this factor
   * to derive a realistic target for each academy division.
   */
  divisionNormalizers: Record<Division, number>;
  /** Short description shown in the UI */
  description: string;
  /** URL to idol avatar/logo */
  avatarUrl?: string;
}

/** Canonical idol roster — all eight supported benchmarks */
export type IdolRoster = Record<IdolId, IdolBenchmarkProfile>;

// ─── Adaptive Drill Plan ──────────────────────────────────────
export type DrillRootCause =
  | 'mechanical_flare'   // technique breakdown regardless of fatigue
  | 'fatigue_decay'      // performance drops under accumulated load
  | 'consistency_gap'    // high variance across attempts
  | 'zone_weakness'      // specific zone below threshold
  | 'biomechanics_fault' // CV-detected form issue
  | 'mental_block';      // pattern of late-session collapse

export type DrillIntensity = 'recovery' | 'moderate' | 'high' | 'max_effort';

export interface PureSweatDrill {
  drillId: string;
  name: string;
  description: string;
  durationMinutes: number;
  reps?: number;
  sets?: number;
  restSeconds: number;
  intensity: DrillIntensity;
  targetZones: CourtZoneId[];
  targetBiomechanicsMetric?: keyof BiomechanicsFrame;
  coachCue: string;          // verbal cue for the coach
  progressionCriteria: string; // when to advance to next drill
}

/**
 * Adaptive drill plan generated by Alpha Coach Engine.
 * Differentiates between fatigue-driven decay and mechanical flare patterns.
 */
export interface AdaptiveDrillPlan {
  planId: string;
  athleteId: string;
  generatedAt: string;       // ISO timestamp
  rootCause: DrillRootCause;
  /**
   * True when the root cause is fatigue-driven load accumulation.
   * False when it is a mechanical / biomechanics issue.
   */
  isFatigueDecay: boolean;
  fatigueScore?: number;     // 0-100 accumulated fatigue estimate
  mechanicalFlareScore?: number; // 0-100 biomechanics deviation severity
  primaryWeakZone?: CourtZoneId;
  /**
   * Progressive drill sequence — ordered from foundational to advanced.
   * First drill is always appropriate for the current fatigue/skill state.
   */
  drills: PureSweatDrill[];
  weeklyVolume: {
    totalSessions: number;
    totalMinutes: number;
    recoveryDaysRequired: number;
  };
  aiRationale: string;       // Human-readable explanation for the coach
  idolTargetId?: IdolId;     // Which idol benchmark this plan is tracking toward
  expiresAt?: string;        // ISO date — plan validity window
}

// ─── Existing types (unchanged) ───────────────────────────────
export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  division: Division;
  presentPlayerIds: string[];
  notes?: string;
}

export interface DrillRoutine {
  id: string;
  title: string;
  category: 'Mecánica de Tiro' | 'Manejo de Balón' | 'Agilidad y Pliometría' | 'Acondicionamiento con Cuerda' | 'Planes por Posición';
  durationMinutes: number;
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  intensity: 'Alta' | 'Media' | 'Intensiva';
  targetDivision?: Division | 'Todas';
  description: string;
  instructions: string[];
}

export interface MatchLivePlayerStat {
  playerId: string;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  turnovers: number;
  plusMinus: number;
  fgMade: number;
  fgAttempted: number;
  threeMade: number;
  threeAttempted: number;
}

export interface MatchSession {
  id: string;
  opponent: string;
  division: Division;
  date: string;
  period: number; // 1-4 o OT
  timeRemaining: string; // MM:SS
  scoreWolves: number;
  scoreOpponent: number;
  playerStats: Record<string, MatchLivePlayerStat>;
  isLive: boolean;
}

export interface PlayStep {
  stepNumber: number;
  description: string;
  offensivePositions: Record<number, { x: number; y: number }>;
  defensivePositions: Record<number, { x: number; y: number }>;
  ballHolderNumber?: number;
}

export interface TacticalPlay {
  id: string;
  name: string;
  type: 'ofensiva' | 'defensiva';
  category: string;
  description: string;
  keyPoints: string[];
  initialOffense: Record<number, { x: number; y: number }>;
  initialDefense: Record<number, { x: number; y: number }>;
  steps: PlayStep[];
}

export interface TournamentTeamStanding {
  teamId: string;
  teamName: string;
  division: Division;
  jj: number;
  jg: number;
  jp: number;
  pf: number;
  pc: number;
  dif: number;
  pts: number;
}

// ─── Physical Engine & Readiness Check-in Types ──────────────
/**
 * Daily readiness check-in completed by an athlete or guardian before practice.
 * Evaluates sleep, neuromuscular energy, joint discomforts, and accumulated game fatigue.
 */
export interface DailyReadinessCheckin {
  athleteId: string;
  date: string;               // ISO date YYYY-MM-DD
  sleepQuality: number;       // 1-5 rating (or hours if numeric input)
  sleepHours?: number;        // Direct hours of sleep (< 5h triggers volume reduction)
  energyLevel: number;        // 1-5 scale (<= 2 triggers reduction)
  jointDiscomforts: boolean | string[]; // boolean or list of affected areas e.g. ['rodilla', 'tobillo']
  weekendGamesCount: number;  // games played over the weekend (>= 4 triggers reduction)
  notes?: string;
  createdAt?: string;         // ISO timestamp
}

export interface ReadinessEvaluationResult {
  athleteId: string;
  date: string;
  readinessScore: number;     // 0-100 composite score
  isVolumeReduced: boolean;   // true if any fatigue trigger fired
  isPlyometricsBanned: boolean; // true if joint discomfort or acute overload
  reductionFactor: number;    // e.g. 0.5 (50% reduction) or 1.0 (normal)
  fatigueTriggers: string[];  // reasons triggered (in Spanish for Coach feedback)
  suggestedModifications: string[]; // actionable adjustments for Coach
  recommendedRecoveryProtocol?: string;
}

/** Individual exercise inside a physical workout block */
export interface WorkoutExercise {
  name: string;
  sets: number;
  reps?: number;
  durationSec?: number;
  equipment: 'peso_corporal' | 'mancuernas_2kg' | 'banda_polea_2kg' | 'cuerda';
  coachingCue: string;        // Spanish verbal cue
  isPlyometric?: boolean;
}

/** Cohesive workout block within a physical tier */
export interface WorkoutBlock {
  id: string;
  name: string;
  focus:
    | 'fuerza_isometria'
    | 'pliometria_salto'
    | 'resistencia_aerobica'
    | 'core_estabilidad'
    | 'prevencion_lesiones'
    | 'tren_superior_ligero'
    | 'recuperacion_activa';
  description: string;
  exercises: WorkoutExercise[];
  targetRepsOrDuration: string;
  restBetweenSetsSec: number;
  intensity: 'baja' | 'moderada' | 'alta' | 'maxima';
}

/** Complete 9-tier physical progression definition */
export interface PhysicalTierDefinition {
  tier: PhysicalTierLevel;
  name: string;               // Spanish title e.g. 'Nivel 0: Acondicionamiento Inicial'
  durationWeeks: number;
  targetWeeklyGames: number;
  progressionMilestones: string[];
  aerobicEngine: {
    targetVo2Max?: number;
    jumpRopeTargetReps: number;
    shuttleRunTargetSec: number;
    description: string;
  };
  multiModalRoutines: WorkoutBlock[];
  guardrails?: {
    maxAgeGroup?: AthleteDNAAgeGroup;
    bodyweightOnly?: boolean;
    aclWarmupRequired?: boolean;
    movementMasteryFocus?: boolean;
  };
}

// ─── Initial Combine Test Records ─────────────────────────────
/** Vertical jump combine test record */
export interface VerticalJumpTest {
  athleteId: string;
  date: string;               // ISO date YYYY-MM-DD
  standingReachCm: number;    // standing reach in cm
  jumpReachCm: number;        // maximum touched height in cm
  verticalJumpCm: number;     // jumpReachCm - standingReachCm
  tierTargetCm?: number;
  percentileRank?: number;    // 0-100 percentile compared to age group
  notes?: string;
  createdAt?: string;
}

/** Official Wild Wolves Protocol 55 Shots combine test record */
export interface Protocol55Shots {
  athleteId: string;
  date: string;               // ISO date YYYY-MM-DD
  freeThrows: { made: number; attempted: 10 };
  midRange: { made: number; attempted: 20 };
  threePointers: { made: number; attempted: 25 };
  totalMade: number;          // sum of all made shots (0-55)
  totalAttempted: 55;         // always 55 official shots
  fgPct: number;              // totalMade / 55 * 100
  scoreTier?: string;         // e.g. 'Tirador Élite', 'Tirador Promesa'
  coachFeedback?: string;     // Spanish feedback
  createdAt?: string;
}

// ─── Shot Physics & Court Trajectory Types ───────────────────
/** Coordinate clicked on 2D/3D court, mapped to FIBA meters */
export interface CourtClickCoordinate {
  x: number;                  // meters from court center or basket baseline
  y: number;                  // lateral meters from basket center
  sectorId?: CourtZoneId;     // mapped 14-zone sector
  distanceToRimM?: number;    // direct horizontal distance to rim center in meters
  angleDeg?: number;          // angle relative to baseline/backboard plane
}

/** Defensive matchup context adjusting shot arc and release height */
export type DefensivePressureLevel =
  | 'sin_marca'
  | 'defensor_igual'
  | 'chaparrito_vs_alto'      // shooter faces defender +20cm taller
  | 'alto_vs_chaparrito';     // shooter faces defender -20cm shorter

/** Discretized point in shot flight parabola */
export interface ShotTrajectoryPoint {
  x: number;                  // horizontal distance traveled from release point (meters)
  y: number;                  // vertical height above court surface (meters)
  t: number;                  // timestamp along trajectory (seconds)
}

/** 4-Pillar biomechanical cues tailored to player, location and contest */
export interface BiomechanicalCues4Pillars {
  pillar1BaseDip: string;     // Stance width, foot angle, dip depth
  pillar2ElbowSetPoint: string; // 90-degree elbow, eye-level set point
  pillar3ReleaseApex: string; // Terminal extension, goose neck wrist snap
  pillar4FollowThroughBalance: string; // Soft landing, 10-toe square balance
}

/** Full physics computation output for a shot from any court coordinate */
export interface ShotPhysicsResult {
  optimalAngleDeg: number;    // optimal release angle in degrees (48°-53° standard)
  entryAngleDeg: number;      // angle at which ball enters the rim (42°-47°)
  usefulRimDiameterCm: number;// 45.7 * sin(entryAngleDeg)
  backspinRevPerSec: number;  // revolutions per second (approx 2-3 rev/sec)
  apexHeightM: number;        // maximum peak trajectory height in meters
  flightTimeSec: number;      // total time in air from release to rim
  isBankShotPossible: boolean;// whether tablonazo / bank shot is viable
  bankTargetPoint?: {
    x: number;
    y: number;
    z: number;
    description: string;      // Spanish description of the backboard target spot
  };
  trajectoryCurve: ShotTrajectoryPoint[];     // optimal parabolic trajectory
  flatTrajectoryCurve: ShotTrajectoryPoint[]; // sub-optimal flat shot (e.g. 36°) for comparison
  biomechanicalCues: BiomechanicalCues4Pillars;
  releaseSpeedMps: number;    // release velocity in meters/sec
  releaseHeightM: number;     // release height above ground in meters
  distanceToRimM: number;     // horizontal distance to rim center in meters
}
