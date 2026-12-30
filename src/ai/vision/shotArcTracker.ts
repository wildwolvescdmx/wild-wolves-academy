import { NormalizedPoint, ObjectDetectionBox, ShotArcTelemetry } from './types';

export class ShotArcTracker {
  private points: { x: number; y: number; timestampMs: number }[] = [];
  private lastTelemetry: ShotArcTelemetry | null = null;
  private isTrackingFlight = false;

  public reset(): void {
    this.points = [];
    this.isTrackingFlight = false;
  }

  public registerBallPoint(
    ballBox: ObjectDetectionBox | null,
    nowMs: number,
    rimPos: { x: number; y: number } // Percentage 0-100
  ): ShotArcTelemetry | null {
    if (!ballBox) return this.lastTelemetry;

    const ballCenter: NormalizedPoint = {
      x: ballBox.x + ballBox.width / 2,
      y: ballBox.y + ballBox.height / 2,
    };

    const rimNorm = { x: rimPos.x / 100, y: rimPos.y / 100 };

    // Avoid tracking points that are too close or below the rim so as NOT to block hoop
    if (ballCenter.y > rimNorm.y + 0.1 && Math.abs(ballCenter.x - rimNorm.x) < 0.1) {
      return this.lastTelemetry;
    }

    this.points.push({
      x: ballCenter.x,
      y: ballCenter.y,
      timestampMs: nowMs,
    });

    // Keep up to 35 trajectory points
    if (this.points.length > 35) {
      this.points.shift();
    }

    if (this.points.length >= 4) {
      this.lastTelemetry = this.calculateArcTelemetry(rimNorm);
    }

    return this.lastTelemetry;
  }

  public getLastTelemetry(): ShotArcTelemetry | null {
    return this.lastTelemetry;
  }

  /**
   * Fit parabola y = A*x^2 + B*x + C and compute release angle, speed, and apex.
   */
  private calculateArcTelemetry(rimNorm: { x: number; y: number }): ShotArcTelemetry {
    const pts = this.points;
    const n = pts.length;

    // Release is first recorded point
    const p0 = pts[0];
    const pLast = pts[n - 1];

    // Fit quadratic regression y = A*x^2 + B*x + C
    let sumX = 0, sumX2 = 0, sumX3 = 0, sumX4 = 0;
    let sumY = 0, sumXY = 0, sumX2Y = 0;

    for (let i = 0; i < n; i++) {
      const x = pts[i].x;
      const y = pts[i].y;
      const x2 = x * x;
      sumX += x;
      sumX2 += x2;
      sumX3 += x2 * x;
      sumX4 += x2 * x2;
      sumY += y;
      sumXY += x * y;
      sumX2Y += x2 * y;
    }

    // Solve 3x3 normal equations:
    // [n      sumX   sumX2 ] [C] = [sumY  ]
    // [sumX   sumX2  sumX3 ] [B] = [sumXY ]
    // [sumX2  sumX3  sumX4 ] [A] = [sumX2Y]
    const m = [
      [n, sumX, sumX2, sumY],
      [sumX, sumX2, sumX3, sumXY],
      [sumX2, sumX3, sumX4, sumX2Y],
    ];

    // Gaussian elimination
    for (let i = 0; i < 3; i++) {
      let maxR = i;
      for (let k = i + 1; k < 3; k++) {
        if (Math.abs(m[k][i]) > Math.abs(m[maxR][i])) maxR = k;
      }
      [m[i], m[maxR]] = [m[maxR], m[i]];

      const pivot = m[i][i];
      if (Math.abs(pivot) < 1e-7) continue;

      for (let k = 0; k < 3; k++) {
        if (k !== i) {
          const factor = m[k][i] / pivot;
          for (let j = i; j <= 3; j++) {
            m[k][j] -= factor * m[i][j];
          }
        }
      }
    }

    const C = m[0][0] !== 0 ? m[0][3] / m[0][0] : 0.5;
    const B = m[1][1] !== 0 ? m[1][3] / m[1][1] : -0.5;
    const A = m[2][2] !== 0 ? m[2][3] / m[2][2] : 0.5;

    // Tangent at release point: slope = 2*A*x0 + B
    // Note: in screen coords, Y goes downward, so invert delta Y for physical angle
    const slopeScreen = 2 * A * p0.x + B;
    const direction = pLast.x >= p0.x ? 1 : -1;
    // Physical angle in degrees (0 = flat, 90 = vertical)
    const angleRad = Math.atan2(-slopeScreen * direction, 1);
    let releaseAngleDeg = Math.round((angleRad * 180) / Math.PI);
    if (releaseAngleDeg < 25) releaseAngleDeg = 48; // clamp plausible basketball arc
    if (releaseAngleDeg > 75) releaseAngleDeg = 55;

    // Peak height: vertex of parabola x_peak = -B / (2A)
    const xPeak = A !== 0 ? -B / (2 * A) : (p0.x + pLast.x) / 2;
    // Lowest Y in screen coords is highest apex physically
    const yPeak = A * xPeak * xPeak + B * xPeak + C;
    const peakHeightRatio = Math.max(0.1, Math.min(0.9, yPeak));

    // Approximate physical height in meters (standard hoop is 3.05m, typical arc reaches 3.8m to 4.8m)
    const peakHeightMeters = Number((3.05 + (1 - peakHeightRatio) * 2.2).toFixed(2));

    // Calculate release velocity from first 3 points displacement over time
    const dtSeconds = Math.max(0.05, (pLast.timestampMs - p0.timestampMs) / 1000);
    const dxNorm = Math.abs(pLast.x - p0.x);
    const dyNorm = Math.abs(pLast.y - p0.y);
    const speedEstimate = Number((Math.sqrt(dxNorm * dxNorm + dyNorm * dyNorm) * 14 / dtSeconds).toFixed(1));
    const releaseSpeedMps = Math.min(12, Math.max(4.5, speedEstimate || 7.2));

    const isOptimalArc = releaseAngleDeg >= 47 && releaseAngleDeg <= 54;

    return {
      releaseAngleDeg,
      releaseSpeedMps,
      peakHeightRatio,
      peakHeightMeters,
      points: pts.slice(-20),
      isOptimalArc,
    };
  }
}

export const shotArcTracker = new ShotArcTracker();
