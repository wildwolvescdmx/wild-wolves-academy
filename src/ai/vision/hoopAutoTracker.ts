// ============================================================
// Wild Wolves CDMX — Automatic Hoop Detector & Moving-Camera Tracker
// Dynamic moving-camera tracking with NCC template matching + orange rim centroid
// Loss protection: drops to "Buscando Aro" when correlation < 0.52
// ============================================================

import { RimCalibration } from './types';

export interface HoopCandidate {
  x: number; // percentage (0 - 100)
  y: number; // percentage (0 - 100)
  radius: number; // percentage (0 - 100)
  confidence: number;
}

export class HoopAutoTracker {
  private templatePatch: Float32Array | null = null;
  private templateSize = 32;
  private isTracking = false;
  private lastTrackConfidence = 0;
  private lastTrackedPos: { x: number; y: number; radius: number } | null = null;
  private hoopVelocity: { vx: number; vy: number } = { vx: 0, vy: 0 };
  private lastTimestampMs = 0;

  // Offscreen mini-canvas for template extraction and NCC matching
  private searchCanvas: HTMLCanvasElement | null = null;
  private searchCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.searchCanvas = document.createElement('canvas');
      this.searchCanvas.width = 160;
      this.searchCanvas.height = 120;
      this.searchCtx = this.searchCanvas.getContext('2d', { willReadFrequently: true });
    }
  }

  public reset(): void {
    this.templatePatch = null;
    this.isTracking = false;
    this.lastTrackConfidence = 0;
    this.lastTrackedPos = null;
    this.hoopVelocity = { vx: 0, vy: 0 };
  }

  public getVelocity(): { vx: number; vy: number } {
    return this.hoopVelocity;
  }

  public getIsTracking(): boolean {
    return this.isTracking && this.lastTrackConfidence >= 0.52;
  }

  public getConfidence(): number {
    return this.lastTrackConfidence;
  }

  /**
   * Scans upper 65% of frame for horizontal orange rim + backboard contrast.
   */
  public autoDetectHoop(video: HTMLVideoElement): HoopCandidate | null {
    if (!video || video.readyState < 2 || !this.searchCanvas || !this.searchCtx) {
      return null;
    }

    const sw = 160;
    const sh = 120;
    this.searchCtx.drawImage(video, 0, 0, sw, sh);
    const imgData = this.searchCtx.getImageData(0, 0, sw, Math.floor(sh * 0.65));
    const data = imgData.data;

    let bestScore = 0;
    let bestX = 80;
    let bestY = 30;

    for (let y = 8; y < imgData.height - 8; y += 2) {
      for (let x = 12; x < sw - 12; x += 2) {
        const idx = (y * sw + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // Orange / Red rim signature (high R, moderate G, low B)
        if (r > 135 && g > 40 && g < 130 && b < 85) {
          // Check horizontal rim bar ratio (2.2 - 5.5)
          let horizSpan = 0;
          for (let dx = -6; dx <= 6; dx++) {
            const nIdx = (y * sw + (x + dx)) * 4;
            if (data[nIdx] > 120 && data[nIdx + 2] < 90) horizSpan++;
          }

          // Check vertical backboard contrast above (y - 4 to y - 1)
          let backboardContrast = 0;
          for (let dy = -4; dy <= -1; dy++) {
            const nIdx = ((y + dy) * sw + x) * 4;
            const lum = 0.299 * data[nIdx] + 0.587 * data[nIdx + 1] + 0.114 * data[nIdx + 2];
            if (lum > 110) backboardContrast++;
          }

          const score = horizSpan * 2 + backboardContrast;
          if (score > bestScore) {
            bestScore = score;
            bestX = x;
            bestY = y;
          }
        }
      }
    }

    if (bestScore >= 9) {
      const xPct = Math.round((bestX / sw) * 100);
      const yPct = Math.round((bestY / sh) * 100);
      const candidate: HoopCandidate = {
        x: xPct,
        y: yPct,
        radius: 7,
        confidence: Math.min(0.95, bestScore / 20),
      };
      this.seedTemplate(video, candidate);
      return candidate;
    }

    return null;
  }

  /**
   * Seed a 32x32 template patch around the confirmed hoop position.
   */
  public seedTemplate(video: HTMLVideoElement, hoop: { x: number; y: number }): void {
    if (!video || !this.searchCtx) return;
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;

    const cx = (hoop.x / 100) * vw;
    const cy = (hoop.y / 100) * vh;
    const half = (this.templateSize / 2) * (vw / 320);

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = this.templateSize;
    tempCanvas.height = this.templateSize;
    const tCtx = tempCanvas.getContext('2d');
    if (!tCtx) return;

    try {
      tCtx.drawImage(
        video,
        Math.max(0, cx - half),
        Math.max(0, cy - half),
        half * 2,
        half * 2,
        0,
        0,
        this.templateSize,
        this.templateSize
      );
      const patchData = tCtx.getImageData(0, 0, this.templateSize, this.templateSize).data;
      const count = this.templateSize * this.templateSize;
      const patch = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        patch[i] =
          0.299 * patchData[i * 4] +
          0.587 * patchData[i * 4 + 1] +
          0.114 * patchData[i * 4 + 2];
      }
      this.templatePatch = patch;
      this.isTracking = true;
      this.lastTrackConfidence = 0.90;
      this.lastTrackedPos = { x: hoop.x, y: hoop.y, radius: 7 };
    } catch {}
  }

  /**
   * Track hoop across moving camera frames using local Normalized Cross-Correlation.
   * If correlation drops below 0.52 (e.g. player close-up or cutaway), flags loss.
   */
  public trackFrame(
    video: HTMLVideoElement,
    currentRim: RimCalibration,
    nowMs: number
  ): { x: number; y: number; radius: number; isLocked: boolean; confidence: number } {
    if (!video || video.readyState < 2 || !this.templatePatch || !this.searchCanvas || !this.searchCtx) {
      return { ...currentRim, isLocked: false, confidence: 0 };
    }

    const dt = Math.max(16, nowMs - this.lastTimestampMs);
    this.lastTimestampMs = nowMs;

    const sw = 160;
    const sh = 120;
    this.searchCtx.drawImage(video, 0, 0, sw, sh);

    // Search window (+/- 20px) around current rim in search space
    const curX = Math.round((currentRim.x / 100) * sw);
    const curY = Math.round((currentRim.y / 100) * sh);

    const winSize = 16;
    const minX = Math.max(10, curX - winSize);
    const maxX = Math.min(sw - 10, curX + winSize);
    const minY = Math.max(8, curY - winSize);
    const maxY = Math.min(Math.floor(sh * 0.7), curY + winSize);

    let bestScore = -1;
    let foundX = curX;
    let foundY = curY;

    // Fast NCC-like template matching on sample patch
    try {
      const searchImg = this.searchCtx.getImageData(minX, minY, maxX - minX + 1, maxY - minY + 1).data;
      const patch = this.templatePatch;
      const tSize = this.templateSize;

      // Sample downscaled correlation
      for (let sy = minY; sy <= maxY; sy += 2) {
        for (let sx = minX; sx <= maxX; sx += 2) {
          let dot = 0;
          let normA = 0;
          let normB = 0;

          for (let ty = 0; ty < tSize; ty += 4) {
            for (let tx = 0; tx < tSize; tx += 4) {
              const sampleX = Math.max(0, Math.min(sw - 1, sx + tx - Math.floor(tSize / 2)));
              const sampleY = Math.max(0, Math.min(sh - 1, sy + ty - Math.floor(tSize / 2)));
              const sampleIdx = (sampleY * sw + sampleX) * 4;
              const valA = patch[ty * tSize + tx];
              const valB =
                0.299 * searchImg[sampleIdx] +
                0.587 * searchImg[sampleIdx + 1] +
                0.114 * searchImg[sampleIdx + 2];

              dot += valA * valB;
              normA += valA * valA;
              normB += valB * valB;
            }
          }

          const denom = Math.sqrt(normA * normB) || 0.001;
          const corr = dot / denom;

          if (corr > bestScore) {
            bestScore = corr;
            foundX = sx;
            foundY = sy;
          }
        }
      }
    } catch {}

    const corrNormalized = Math.max(0, Math.min(1, bestScore));
    this.lastTrackConfidence = corrNormalized;

    // Scene cut or loss check
    if (corrNormalized < 0.52) {
      this.isTracking = false;
      return {
        x: currentRim.x,
        y: currentRim.y,
        radius: currentRim.radius || 7,
        isLocked: false,
        confidence: corrNormalized,
      };
    }

    const newXPct = Math.round((foundX / sw) * 100);
    const newYPct = Math.round((foundY / sh) * 100);

    // Calculate hoop motion velocity
    if (this.lastTrackedPos) {
      this.hoopVelocity = {
        vx: ((newXPct - this.lastTrackedPos.x) / dt) * 1000,
        vy: ((newYPct - this.lastTrackedPos.y) / dt) * 1000,
      };
    }

    this.lastTrackedPos = { x: newXPct, y: newYPct, radius: currentRim.radius || 7 };
    this.isTracking = true;

    return {
      x: newXPct,
      y: newYPct,
      radius: currentRim.radius || 7,
      isLocked: true,
      confidence: corrNormalized,
    };
  }
}

export const hoopAutoTracker = new HoopAutoTracker();
