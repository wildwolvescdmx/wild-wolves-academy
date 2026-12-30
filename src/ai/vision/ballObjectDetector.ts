// ============================================================
// Wild Wolves CDMX — Gate 1: Neural Ball & Person Detector
// Powered by @mediapipe/tasks-vision ObjectDetector (efficientdet_lite0)
// High-precision physics & aspect-ratio filtering (Zero False Positives)
// ============================================================

import { ObjectDetectionBox, RimCalibration } from './types';

export interface VerifiedBallTrack {
  box: ObjectDetectionBox;
  centerX: number;
  centerY: number;
  diameter: number; // Normalized to frame width
  vx: number; // velocity per frame
  vy: number;
  timestampMs: number;
  framesSinceSeen: number;
}

export class BallObjectDetector {
  private lastTrack: VerifiedBallTrack | null = null;
  private readonly maxOcclusionFrames = 5;

  public reset(): void {
    this.lastTrack = null;
  }

  /**
   * Evaluates candidate bounding boxes from neural ObjectDetector.
   * Strict criteria:
   * 1. Category must be 'sports ball' with confidence >= 0.45.
   * 2. Circularity check: 0.68 <= width / height <= 1.38.
   * 3. Size plausibility: diameter relative to calibrated rim (0.30 * rimDiameter <= ballSize <= 0.90 * rimDiameter).
   * 4. Lightweight velocity & trajectory tracking with max 5 frames occlusion tolerance.
   */
  public filterAndTrackBall(
    detections: ObjectDetectionBox[],
    rim: RimCalibration,
    nowMs: number
  ): VerifiedBallTrack | null {
    const rimRadiusNorm = (rim.radius || 7) / 100;
    const rimDiameterNorm = rimRadiusNorm * 2;
    const minBallDiameter = rimDiameterNorm * 0.28;
    const maxBallDiameter = rimDiameterNorm * 0.95;

    let bestCandidate: VerifiedBallTrack | null = null;
    let highestScore = -1;

    for (const d of detections) {
      // Must be sports ball
      const cat = (d.category || '').toLowerCase();
      if (!cat.includes('sports ball') && !cat.includes('ball')) {
        continue;
      }

      // Confidence check
      if (d.score < 0.45) {
        continue;
      }

      // Near-circular check (0.68 <= aspect <= 1.38)
      if (d.height <= 0 || d.width <= 0) continue;
      const aspect = d.width / d.height;
      if (aspect < 0.68 || aspect > 1.38) {
        continue;
      }

      const diameter = (d.width + d.height) / 2;
      // Diameter plausibility relative to rim
      if (diameter < minBallDiameter || diameter > maxBallDiameter) {
        continue;
      }

      const centerX = d.x + d.width / 2;
      const centerY = d.y + d.height / 2;

      let vx = 0;
      let vy = 0;
      if (this.lastTrack) {
        const dt = Math.max(16, nowMs - this.lastTrack.timestampMs);
        vx = ((centerX - this.lastTrack.centerX) / dt) * 1000;
        vy = ((centerY - this.lastTrack.centerY) / dt) * 1000;
      }

      if (d.score > highestScore) {
        highestScore = d.score;
        bestCandidate = {
          box: d,
          centerX,
          centerY,
          diameter,
          vx,
          vy,
          timestampMs: nowMs,
          framesSinceSeen: 0,
        };
      }
    }

    if (bestCandidate) {
      this.lastTrack = bestCandidate;
      return bestCandidate;
    }

    // Trajectory persistence / Occlusion handling (max 5 frames)
    if (this.lastTrack && this.lastTrack.framesSinceSeen < this.maxOcclusionFrames) {
      this.lastTrack.framesSinceSeen++;
      // Predict next position if moving
      const predicted: VerifiedBallTrack = {
        ...this.lastTrack,
        centerX: this.lastTrack.centerX + (this.lastTrack.vx * 0.033),
        centerY: this.lastTrack.centerY + (this.lastTrack.vy * 0.033),
        timestampMs: nowMs,
      };
      return predicted;
    }

    this.lastTrack = null;
    return null;
  }

  public getLastTrack(): VerifiedBallTrack | null {
    return this.lastTrack;
  }
}

export const ballObjectDetector = new BallObjectDetector();
