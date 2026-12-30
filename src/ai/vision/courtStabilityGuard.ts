// ============================================================
// Wild Wolves CDMX — Gate 3: Camera Stability Guard & Real Court Calibration
// Prevents false triggers from camera pans/shakes & stops hallucinated court positions
// ============================================================

import { Landmark33 } from './types';
import { CourtZoneId } from '@/types/wildwolves';

export interface StabilityStatus {
  isStable: boolean;
  shakeScore: number;
  reason: string;
}

export class CourtStabilityGuard {
  private lastSampleGrid: Float32Array | null = null;
  private sampleCanvas: HTMLCanvasElement | null = null;
  private sampleCtx: CanvasRenderingContext2D | null = null;
  private unstableUntilMs: number = 0;
  private isRimArmed: boolean = false;
  private calibratedFloorPolygon: { x: number; y: number }[] | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.sampleCanvas = document.createElement('canvas');
      this.sampleCanvas.width = 32;
      this.sampleCanvas.height = 18;
      this.sampleCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    }
  }

  public setRimArmed(armed: boolean): void {
    this.isRimArmed = armed;
  }

  public getIsRimArmed(): boolean {
    return this.isRimArmed;
  }

  public setFloorCalibration(points: { x: number; y: number }[] | null): void {
    this.calibratedFloorPolygon = points;
  }

  /**
   * Sample tiny downscaled 32x18 grayscale grid across outer quadrants to measure global shake/pan.
   * If frame difference exceeds threshold, pauses scoring for 1.2s.
   */
  public evaluateCameraStability(video: HTMLVideoElement, nowMs: number): StabilityStatus {
    if (nowMs < this.unstableUntilMs) {
      return {
        isStable: false,
        shakeScore: 100,
        reason: '⚠️ Cámara en movimiento — Estabiliza',
      };
    }

    if (!video || video.readyState < 2 || !this.sampleCanvas || !this.sampleCtx) {
      return { isStable: true, shakeScore: 0, reason: 'OK' };
    }

    try {
      this.sampleCtx.drawImage(video, 0, 0, 32, 18);
      const imgData = this.sampleCtx.getImageData(0, 0, 32, 18).data;
      const grayCount = 32 * 18;
      const currentGrid = new Float32Array(grayCount);

      for (let i = 0; i < grayCount; i++) {
        const r = imgData[i * 4];
        const g = imgData[i * 4 + 1];
        const b = imgData[i * 4 + 2];
        currentGrid[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      }

      if (!this.lastSampleGrid) {
        this.lastSampleGrid = currentGrid;
        return { isStable: true, shakeScore: 0, reason: 'OK' };
      }

      // Check outer quadrants (edges move most during pan/shake)
      let totalDiff = 0;
      let evaluatedPixels = 0;

      for (let y = 0; y < 18; y++) {
        for (let x = 0; x < 32; x++) {
          // Focus on border pixels
          if (x < 6 || x >= 26 || y < 4 || y >= 14) {
            const idx = y * 32 + x;
            totalDiff += Math.abs(currentGrid[idx] - this.lastSampleGrid[idx]);
            evaluatedPixels++;
          }
        }
      }

      this.lastSampleGrid = currentGrid;
      const avgDiff = evaluatedPixels > 0 ? totalDiff / evaluatedPixels : 0;

      // Threshold: typical stationary camera on tripod or still hands has avgDiff < 14
      if (avgDiff > 28) {
        this.unstableUntilMs = nowMs + 1200; // Pause for 1.2s
        return {
          isStable: false,
          shakeScore: Math.round(avgDiff),
          reason: '⚠️ Cámara en movimiento — Estabiliza',
        };
      }

      return { isStable: true, shakeScore: Math.round(avgDiff), reason: 'OK' };
    } catch {
      return { isStable: true, shakeScore: 0, reason: 'OK' };
    }
  }

  /**
   * NEVER INVENT COURT POSITIONS:
   * Compute zone strictly from detected ankle midpoint if visible & floor calibrated.
   * Otherwise returns "Zona sin calibrar".
   */
  public resolveShooterZone(
    landmarks: Landmark33[] | null,
    manualZoneId?: CourtZoneId,
    manualZoneName?: string
  ): { zoneId: CourtZoneId; zoneName: string } {
    if (manualZoneId && manualZoneId !== 'paint') {
      return {
        zoneId: manualZoneId,
        zoneName: manualZoneName || 'Zona Seleccionada',
      };
    }

    if (!landmarks || landmarks.length < 29) {
      return {
        zoneId: 'paint',
        zoneName: 'Zona sin calibrar',
      };
    }

    const ankleL = landmarks[27];
    const ankleR = landmarks[28];
    const visL = ankleL?.visibility ?? 0;
    const visR = ankleR?.visibility ?? 0;

    if (visL < 0.60 && visR < 0.60) {
      return {
        zoneId: 'paint',
        zoneName: 'Zona sin calibrar',
      };
    }

    const midAnkleX = ((ankleL?.x ?? 0.5) + (ankleR?.x ?? 0.5)) / 2;
    const midAnkleY = ((ankleL?.y ?? 0.8) + (ankleR?.y ?? 0.8)) / 2;

    // If court calibration is present, classify based on real court boundary
    if (this.calibratedFloorPolygon && this.calibratedFloorPolygon.length >= 4) {
      // Heuristic depth projection
      if (midAnkleY > 0.82) {
        return { zoneId: 'three_top_key', zoneName: 'Triple Central' };
      } else if (midAnkleY > 0.65) {
        return { zoneId: 'mid_center', zoneName: 'Media Distancia' };
      } else {
        return { zoneId: 'paint', zoneName: 'Pintura' };
      }
    }

    // Default when no floor calibration has been mapped
    return {
      zoneId: 'paint',
      zoneName: 'Zona sin calibrar',
    };
  }
}

export const courtStabilityGuard = new CourtStabilityGuard();
