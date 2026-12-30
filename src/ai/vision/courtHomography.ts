import { CourtZoneId } from '@/types/wildwolves';
import { Court4Points, CourtZoneResult, Landmark33, NormalizedPoint } from './types';

/**
 * Standard 4-point court calibration points (default camera placement behind baseline or high-angle).
 * Coordinates are normalized [0, 1].
 */
export const DEFAULT_COURT_4POINTS: Court4Points = {
  topLeft: { x: 0.28, y: 0.42 },     // Free Throw Line Left Corner
  topRight: { x: 0.72, y: 0.42 },    // Free Throw Line Right Corner
  bottomLeft: { x: 0.10, y: 0.88 },  // Baseline Key Left Corner
  bottomRight: { x: 0.90, y: 0.88 }, // Baseline Key Right Corner
};

/**
 * Corresponding physical court positions in FIBA meters.
 * Origin (0, 0) is at the center of the rim at ground level.
 * X: -7.5m (left sideline) to +7.5m (right sideline).
 * Y: 0m (rim center) to 14m (half-court line).
 * Baseline is at Y = -1.575m (basket is 1.575m in front of baseline).
 * Key corners: X = -2.45m to +2.45m.
 * Free Throw line: Y = 4.225m from rim (5.80m from baseline).
 */
const FIBA_DEST_POINTS = [
  { x: -2.45, y: 4.225 }, // Top Left (Free throw line left)
  { x: 2.45, y: 4.225 },  // Top Right (Free throw line right)
  { x: -2.45, y: -1.575 }, // Bottom Left (Baseline key left)
  { x: 2.45, y: -1.575 },  // Bottom Right (Baseline key right)
];

/**
 * Compute 3x3 Homography Matrix mapping source points to destination points.
 * Uses Gaussian elimination with partial pivoting.
 */
export function computeHomographyMatrix(src: Court4Points): number[] {
  const ptsSrc = [src.topLeft, src.topRight, src.bottomLeft, src.bottomRight];
  const ptsDst = FIBA_DEST_POINTS;

  // Construct 8x8 system Ah = b where h is [h00, h01, h02, h10, h11, h12, h20, h21] with h22 = 1
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = ptsSrc[i].x;
    const sy = ptsSrc[i].y;
    const dx = ptsDst[i].x;
    const dy = ptsDst[i].y;

    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);

    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  // Gaussian elimination
  const n = 8;
  for (let p = 0; p < n; p++) {
    let maxRow = p;
    for (let r = p + 1; r < n; r++) {
      if (Math.abs(A[r][p]) > Math.abs(A[maxRow][p])) {
        maxRow = r;
      }
    }

    // Swap rows in A and b
    [A[p], A[maxRow]] = [A[maxRow], A[p]];
    [b[p], b[maxRow]] = [b[maxRow], b[p]];

    const pivot = A[p][p];
    if (Math.abs(pivot) < 1e-9) {
      continue; // Near singular, skip
    }

    // Eliminate below and above
    for (let r = 0; r < n; r++) {
      if (r !== p) {
        const factor = A[r][p] / pivot;
        for (let c = p; c < n; c++) {
          A[r][c] -= factor * A[p][c];
        }
        b[r] -= factor * b[p];
      }
    }
  }

  // Back substitution
  const h: number[] = new Array(9);
  for (let i = 0; i < 8; i++) {
    h[i] = Math.abs(A[i][i]) > 1e-9 ? b[i] / A[i][i] : 0;
  }
  h[8] = 1.0;

  return h;
}

/**
 * Apply 3x3 Homography matrix to transform screen/camera normalized point to FIBA court coordinates (meters).
 */
export function applyHomography(H: number[], pt: NormalizedPoint): { x: number; y: number } {
  const denom = H[6] * pt.x + H[7] * pt.y + H[8];
  if (Math.abs(denom) < 1e-6) {
    return { x: 0, y: 0 };
  }

  const courtX = (H[0] * pt.x + H[1] * pt.y + H[2]) / denom;
  const courtY = (H[3] * pt.x + H[4] * pt.y + H[5]) / denom;

  return { x: courtX, y: courtY };
}

/**
 * Classify court position (X, Y in meters relative to rim) into 14 FIBA Zones.
 */
export function classifyCourtZone(courtPos: { x: number; y: number }): CourtZoneResult {
  const { x, y } = courtPos;
  // Distance from rim center (0, 0) in meters
  const dist = Math.sqrt(x * x + y * y);

  // 1. Zona Restringida (Semi-círculo de 1.25m bajo el aro)
  if (dist <= 1.25 && y >= -1.0) {
    return {
      zoneId: 'restricted_rim',
      zoneName: 'Zona Restringida / Aro',
      shotType: 'Mid-Range',
      courtCoords: courtPos,
      distanceToRimMeters: Number(dist.toFixed(2)),
    };
  }

  // 2. Pintura / Zona de 3 segundos (|X| <= 2.45m y Y <= 4.225m)
  if (Math.abs(x) <= 2.45 && y <= 4.225 && y >= -1.575) {
    // Si está justo en la línea de tiro libre (Y ~ 4.22m, dist ~ 4.22m)
    if (y >= 3.8 && Math.abs(x) <= 1.2) {
      return {
        zoneId: 'mid_center',
        zoneName: 'Línea de Tiro Libre',
        shotType: 'Free Throw',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }

    return {
      zoneId: 'paint',
      zoneName: 'La Pintura',
      shotType: 'Mid-Range',
      courtCoords: courtPos,
      distanceToRimMeters: Number(dist.toFixed(2)),
    };
  }

  // 3. Tiros Triples (FIBA: 6.75m en el arco, 6.60m en las esquinas con Y <= 1.5m respecto al aro)
  const isCornerThree = Math.abs(x) >= 6.4 && y <= 1.6;
  const isArcThree = dist >= 6.70;

  if (isCornerThree || isArcThree) {
    if (x < -4.5 && y <= 2.0) {
      return {
        zoneId: 'three_corner_left',
        zoneName: 'Triple Esquina Izquierda',
        shotType: '3-Point',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }
    if (x > 4.5 && y <= 2.0) {
      return {
        zoneId: 'three_corner_right',
        zoneName: 'Triple Esquina Derecha',
        shotType: '3-Point',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }
    if (x < -2.2) {
      return {
        zoneId: 'three_wing_left',
        zoneName: 'Triple Ala Izquierda',
        shotType: '3-Point',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }
    if (x > 2.2) {
      return {
        zoneId: 'three_wing_right',
        zoneName: 'Triple Ala Derecha',
        shotType: '3-Point',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }
    return {
      zoneId: 'three_top_key',
      zoneName: 'Triple Frontal / Cabecera',
      shotType: '3-Point',
      courtCoords: courtPos,
      distanceToRimMeters: Number(dist.toFixed(2)),
    };
  }

  // 4. Tiros de Media Distancia (Mid-Range)
  // Corta esquina (Short corners)
  if (Math.abs(x) > 2.45 && y <= 2.0) {
    if (x < 0) {
      return {
        zoneId: 'short_corner_left',
        zoneName: 'Corta Esquina Izquierda',
        shotType: 'Mid-Range',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    } else {
      return {
        zoneId: 'short_corner_right',
        zoneName: 'Corta Esquina Derecha',
        shotType: 'Mid-Range',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }
  }

  // Codos de la zona (Elbows)
  if (Math.abs(x) >= 1.8 && Math.abs(x) <= 3.8 && y >= 3.6 && y <= 5.2) {
    if (x < 0) {
      return {
        zoneId: 'elbow_left',
        zoneName: 'Codo Izquierdo',
        shotType: 'Mid-Range',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    } else {
      return {
        zoneId: 'elbow_right',
        zoneName: 'Codo Derecho',
        shotType: 'Mid-Range',
        courtCoords: courtPos,
        distanceToRimMeters: Number(dist.toFixed(2)),
      };
    }
  }

  // Media distancia central (Mid Center)
  if (Math.abs(x) <= 2.2 && y > 4.225) {
    return {
      zoneId: 'mid_center',
      zoneName: 'Media Distancia Central',
      shotType: 'Mid-Range',
      courtCoords: courtPos,
      distanceToRimMeters: Number(dist.toFixed(2)),
    };
  }

  // Media distancia alas
  if (x < 0) {
    return {
      zoneId: 'mid_left',
      zoneName: 'Media Distancia Ala Izquierda',
      shotType: 'Mid-Range',
      courtCoords: courtPos,
      distanceToRimMeters: Number(dist.toFixed(2)),
    };
  }

  return {
    zoneId: 'mid_right',
    zoneName: 'Media Distancia Ala Derecha',
    shotType: 'Mid-Range',
    courtCoords: courtPos,
    distanceToRimMeters: Number(dist.toFixed(2)),
  };
}

/**
 * Extract player's ground contact point from 33-point Swish/Kima pose landmarks.
 * Uses ankles (27, 28) and foot index (31, 32).
 */
export function extractPlayerGroundContact(landmarks: Landmark33[]): NormalizedPoint | null {
  if (!landmarks || landmarks.length < 33) return null;

  const leftAnkle = landmarks[27];
  const rightAnkle = landmarks[28];
  const leftFoot = landmarks[31];
  const rightFoot = landmarks[32];

  const points: { x: number; y: number }[] = [];

  if (leftAnkle && (leftAnkle.visibility === undefined || leftAnkle.visibility > 0.35)) {
    points.push({ x: leftAnkle.x, y: leftAnkle.y });
  }
  if (rightAnkle && (rightAnkle.visibility === undefined || rightAnkle.visibility > 0.35)) {
    points.push({ x: rightAnkle.x, y: rightAnkle.y });
  }
  if (leftFoot && (leftFoot.visibility === undefined || leftFoot.visibility > 0.35)) {
    points.push({ x: leftFoot.x, y: leftFoot.y });
  }
  if (rightFoot && (rightFoot.visibility === undefined || rightFoot.visibility > 0.35)) {
    points.push({ x: rightFoot.x, y: rightFoot.y });
  }

  if (points.length === 0) return null;

  // Ground contact point: average X, maximum Y (lowest point on the floor in image coordinates)
  const avgX = points.reduce((acc, p) => acc + p.x, 0) / points.length;
  const maxY = Math.max(...points.map(p => p.y));

  return { x: avgX, y: maxY };
}

/**
 * Classify player's shooting zone given landmarks and current 4-point homography matrix.
 */
export function classifyPlayerShootingZone(
  landmarks: Landmark33[],
  H: number[]
): CourtZoneResult | null {
  const groundPt = extractPlayerGroundContact(landmarks);
  if (!groundPt) return null;

  const courtPos = applyHomography(H, groundPt);
  return classifyCourtZone(courtPos);
}
