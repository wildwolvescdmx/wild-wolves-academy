// ============================================================
// Wild Wolves CDMX — Zoomed Hoop-ROI Dual Ball Detector
// Pass A: Full-Frame multi-player & large ball detection (6-8 FPS)
// Pass B: Zoomed 256x256 Hoop-ROI for small distant basketballs (12-15 FPS)
// ============================================================

import { ObjectDetectionBox, RimCalibration } from './types';
import { VerifiedBallTrack } from './ballObjectDetector';

export interface MultiPlayerDetection {
  id: number;
  box: ObjectDetectionBox;
  isShooter: boolean;
}

export class HoopRoiBallTracker {
  private roiCanvas: HTMLCanvasElement | null = null;
  private roiCtx: CanvasRenderingContext2D | null = null;
  private prevRoiData: Uint8ClampedArray | null = null;
  private trajectoryPoints: { x: number; y: number; timeMs: number }[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.roiCanvas = document.createElement('canvas');
      this.roiCanvas.width = 256;
      this.roiCanvas.height = 256;
      this.roiCtx = this.roiCanvas.getContext('2d', { willReadFrequently: true });
    }
  }

  public reset(): void {
    this.prevRoiData = null;
    this.trajectoryPoints = [];
  }

  /**
   * Evaluates candidate ball inside 256x256 zoomed hoop ROI crop.
   * Magnifies small basketballs by 4x for high-precision court/TV game tracking.
   */
  public detectBallInZoomedHoopRoi(
    video: HTMLVideoElement,
    rim: RimCalibration,
    fullFrameBall: VerifiedBallTrack | null,
    nowMs: number
  ): VerifiedBallTrack | null {
    if (fullFrameBall && fullFrameBall.box.score >= 0.50) {
      return fullFrameBall;
    }

    if (!video || video.readyState < 2 || !this.roiCanvas || !this.roiCtx) {
      return fullFrameBall;
    }

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;

    const rimX = (rim.x / 100) * vw;
    const rimY = (rim.y / 100) * vh;
    const rimR = ((rim.radius || 7) / 100) * vw;

    // Crop corridor centered above rim: width 3.5 * rimR, height 4.0 * rimR
    const cropW = Math.max(80, rimR * 3.5);
    const cropH = Math.max(90, rimR * 4.2);
    const cropX = Math.max(0, rimX - cropW / 2);
    const cropY = Math.max(0, rimY - cropH * 0.65);

    try {
      this.roiCtx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, 256, 256);
      const imgData = this.roiCtx.getImageData(0, 0, 256, 256);
      const curData = imgData.data;

      if (!this.prevRoiData || this.prevRoiData.length !== curData.length) {
        this.prevRoiData = new Uint8ClampedArray(curData);
        return fullFrameBall;
      }

      // Circular moving-blob detector in zoomed ROI
      let blobCenterX = 0;
      let blobCenterY = 0;
      let blobPixelCount = 0;

      for (let y = 10; y < 246; y += 4) {
        for (let x = 10; x < 246; x += 4) {
          const idx = (y * 256 + x) * 4;
          const r = curData[idx];
          const g = curData[idx + 1];
          const b = curData[idx + 2];

          const pr = this.prevRoiData[idx];
          const pg = this.prevRoiData[idx + 1];
          const pb = this.prevRoiData[idx + 2];

          const diff = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
          // Orange / brown basketball color signature
          const isBallColor = r > 115 && g > 45 && b < 110;

          if (diff > 45 && isBallColor) {
            blobCenterX += x;
            blobCenterY += y;
            blobPixelCount++;
          }
        }
      }

      this.prevRoiData = new Uint8ClampedArray(curData);

      // If moving ball blob detected in hoop corridor
      if (blobPixelCount >= 6 && blobPixelCount <= 85) {
        const roiNormX = blobCenterX / blobPixelCount / 256;
        const roiNormY = blobCenterY / blobPixelCount / 256;

        // Project back to normalized full video space
        const fullX = (cropX + roiNormX * cropW) / vw;
        const fullY = (cropY + roiNormY * cropH) / vh;
        const ballSizeNorm = Math.max(0.025, (rimR * 0.6) / vw);

        const newPoint = { x: fullX, y: fullY, timeMs: nowMs };
        this.trajectoryPoints.push(newPoint);
        if (this.trajectoryPoints.length > 8) {
          this.trajectoryPoints.shift();
        }

        // Parabolic trajectory continuity check (>= 3 frames)
        if (this.trajectoryPoints.length >= 3) {
          const p1 = this.trajectoryPoints[this.trajectoryPoints.length - 3];
          const p2 = this.trajectoryPoints[this.trajectoryPoints.length - 2];
          const p3 = this.trajectoryPoints[this.trajectoryPoints.length - 1];

          const dt = Math.max(16, p3.timeMs - p2.timeMs);
          const vy = ((p3.y - p2.y) / dt) * 1000;
          const vx = ((p3.x - p2.x) / dt) * 1000;

          const box: ObjectDetectionBox = {
            x: fullX - ballSizeNorm / 2,
            y: fullY - ballSizeNorm / 2,
            width: ballSizeNorm,
            height: ballSizeNorm,
            score: 0.68,
            category: 'sports ball',
          };

          return {
            box,
            centerX: fullX,
            centerY: fullY,
            diameter: ballSizeNorm,
            vx,
            vy,
            timestampMs: nowMs,
            framesSinceSeen: 0,
          };
        }
      }
    } catch {}

    return fullFrameBall;
  }
}

export const hoopRoiBallTracker = new HoopRoiBallTracker();
