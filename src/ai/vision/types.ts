import { CourtZoneId } from '@/types/wildwolves';

export interface NormalizedPoint {
  x: number; // 0 to 1
  y: number; // 0 to 1
  z?: number;
  visibility?: number;
}

export interface Landmark33 {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

/** 33-point Swish / Kima Pose Landmarks standard */
export interface PoseLandmarks33 {
  landmarks: Landmark33[];
  confidence: number;
}

export interface ObjectDetectionBox {
  x: number; // 0 to 1
  y: number; // 0 to 1
  width: number;
  height: number;
  score: number;
  category: string;
}

/** 4-point court calibration corners in normalized camera coordinates */
export interface Court4Points {
  topLeft: NormalizedPoint;     // Free Throw / Top of Key Left
  topRight: NormalizedPoint;    // Free Throw / Top of Key Right
  bottomLeft: NormalizedPoint;  // Baseline Corner Left
  bottomRight: NormalizedPoint; // Baseline Corner Right
}

/** Court Zone Classification Result */
export interface CourtZoneResult {
  zoneId: CourtZoneId;
  zoneName: string;
  shotType: 'Free Throw' | 'Mid-Range' | '3-Point';
  courtCoords: { x: number; y: number }; // in meters relative to basket
  distanceToRimMeters: number;
}

/** Rim calibration geometry */
export interface RimCalibration {
  x: number; // percentage 0 to 100
  y: number; // percentage 0 to 100
  radius: number; // percentage 0 to 100
  confidenceThreshold: number; // 0.45 to 0.85
}

/** Shot arc flight metrics */
export interface ShotArcTelemetry {
  releaseAngleDeg: number;  // Ideal: 48° - 53°
  releaseSpeedMps: number;  // Speed at release (m/s)
  peakHeightRatio: number;  // Peak apex (0-1 normalized)
  peakHeightMeters: number; // Peak apex in meters (estimated)
  points: { x: number; y: number; timestampMs: number }[];
  isOptimalArc: boolean;    // true if angle between 47° and 54°
}

/** Rolling Ring Buffer Frame for 0.5x Slow-Motion Replay */
export interface RollingFrame {
  timestampMs: number;
  imageSnapshot: ImageData | HTMLCanvasElement | ImageBitmap | string;
  landmarks: Landmark33[] | null;
  ballBox: ObjectDetectionBox | null;
  kneeAngleDeg: number;
  elbowAngleDeg: number;
  releaseHeightRatio: number;
  hasPlayer: boolean;
}

/** HomeCourt Agility Drill Target */
export interface AgilityTarget {
  id: string;
  x: number; // 0 to 1
  y: number; // 0 to 1
  radius: number; // 0 to 1
  spawnTimeMs: number;
  lifespanMs: number;
  state: 'active' | 'touched' | 'expired';
  touchReactionTimeMs?: number;
  assignedLimb?: 'hand' | 'foot' | 'any';
}

/** Agility Drill Session State */
export interface AgilityDrillSession {
  isActive: boolean;
  score: number;
  targetCount: number;
  maxTargets: number;
  hitCount: number;
  missedCount: number;
  currentStreak: number;
  averageReactionTimeMs: number;
  bestReactionTimeMs: number;
  lastReactionTimeMs: number | null;
  targets: AgilityTarget[];
}
