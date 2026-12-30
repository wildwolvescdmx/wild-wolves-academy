import { CourtZoneId } from '../types/wildwolves';

export interface PerspectivePoint {
  id: 'hoop' | 'free_throw' | 'left_corner' | 'right_corner';
  label: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export interface RimBoxCalibration {
  hoopX: number; // % 0-100
  hoopY: number; // % 0-100
  rimWidth: number; // %
  netExitY: number; // %
}

export interface BiomechanicsMetrics {
  hasShooter: boolean;
  score: number;
  kneeAngle: number;
  kneeStatus: string;
  elbowAngle: number;
  elbowStatus: string;
  releaseHeightRatio: number;
  releaseStatus: string;
  balanceScore: number;
  balanceStatus: string;
  feedbackAdvice: string;
}

/**
 * Calculates 2D angle between 3 landmarks (A - B - C, where B is the vertex)
 */
export function calculateJointAngle(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) {
    angle = 360.0 - angle;
  }
  return Math.round(angle);
}

/**
 * Map shooter feet position to 14-Zone FIBA Court Classification
 */
export function classifyShotZoneFromFeet(
  feetX: number,
  feetY: number,
  hoop: { x: number; y: number }
): { zoneId: CourtZoneId; zoneName: string; category: 'tiro_libre' | 'media' | 'triple' } {
  // Distance from feet to hoop in screen space
  const dx = feetX - hoop.x;
  const dy = feetY - hoop.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Near paint / restricted
  if (dist < 18) {
    return { zoneId: 'restricted_rim', zoneName: 'Bajo el Aro (Pintura)', category: 'media' };
  }

  // Free throw line zone (distance between 18 and 32, center aligned)
  if (dist >= 18 && dist <= 35 && Math.abs(dx) < 14 && feetY > hoop.y) {
    return { zoneId: 'paint', zoneName: 'Línea de Tiro Libre', category: 'tiro_libre' };
  }

  // Corners (extreme lateral)
  if (feetY < 45) {
    if (feetX < 25) {
      return { zoneId: 'three_corner_left', zoneName: 'Triple Esquina Izquierda', category: 'triple' };
    }
    if (feetX > 75) {
      return { zoneId: 'three_corner_right', zoneName: 'Triple Esquina Derecha', category: 'triple' };
    }
  }

  // Wings (3-point arc)
  if (dist > 45) {
    if (feetX < 35) {
      return { zoneId: 'three_wing_left', zoneName: 'Triple Ala Izquierda', category: 'triple' };
    }
    if (feetX > 65) {
      return { zoneId: 'three_wing_right', zoneName: 'Triple Ala Derecha', category: 'triple' };
    }
    return { zoneId: 'three_top_key', zoneName: 'Triple Frontal', category: 'triple' };
  }

  // Mid-Range
  if (feetX < 40) {
    return { zoneId: 'mid_left', zoneName: 'Media Distancia Codo Izquierdo', category: 'media' };
  }
  if (feetX > 60) {
    return { zoneId: 'mid_right', zoneName: 'Media Distancia Codo Derecho', category: 'media' };
  }

  return { zoneId: 'mid_center', zoneName: 'Media Distancia Central', category: 'media' };
}
