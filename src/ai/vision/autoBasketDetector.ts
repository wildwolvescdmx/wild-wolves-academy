// ============================================================
// Wild Wolves CDMX — Continuous Automatic Ball-in-Basket Detector
// Ultra-fast cropped ROI scanner (64x80px, <3ms per frame)
// Zone A (Rim Entry) -> Zone B (Net Drop) State Machine
// ============================================================

import { RimCalibration } from './types';

export interface AutoBasketVerdict {
  isMake: boolean;
  confidence: number;
  timestampMs: number;
  entryDurationMs: number;
}

export type AutoDetectorState = 'IDLE' | 'BALL_AT_RIM' | 'COOLDOWN';

export class AutoBasketDetector {
  private state: AutoDetectorState = 'IDLE';
  private zoneATriggerMs = 0;
  private cooldownUntilMs = 0;

  // Offscreen mini canvas strictly for 64x80 ROI sampling
  private roiCanvas: HTMLCanvasElement | null = null;
  private roiCtx: CanvasRenderingContext2D | null = null;
  private prevFrameData: Uint8ClampedArray | null = null;

  // Live Micro-Telemetry Flags for Rim Reticle
  private zoneAActive = false;
  private zoneBActive = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.roiCanvas = document.createElement('canvas');
      this.roiCanvas.width = 64;
      this.roiCanvas.height = 80;
      this.roiCtx = this.roiCanvas.getContext('2d', { willReadFrequently: true });
    }
  }

  public getTelemetry() {
    return {
      zoneAActive: this.zoneAActive,
      zoneBActive: this.zoneBActive,
      state: this.state,
    };
  }

  public reset(): void {
    this.state = 'IDLE';
    this.zoneATriggerMs = 0;
    this.zoneAActive = false;
    this.zoneBActive = false;
    this.prevFrameData = null;
  }

  /**
   * Automatic fast heuristic to find rim location by scanning top 60% of frame for orange/red rim pixels.
   */
  public autoLocateRim(video: HTMLVideoElement): { x: number; y: number } | null {
    if (!video || video.readyState < 2) return null;

    try {
      const scanCanvas = document.createElement('canvas');
      scanCanvas.width = 160;
      scanCanvas.height = 120;
      const ctx = scanCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;

      ctx.drawImage(video, 0, 0, 160, 120);
      const img = ctx.getImageData(0, 0, 160, Math.floor(120 * 0.6));
      const data = img.data;

      let bestScore = 0;
      let bestX = 80;
      let bestY = 30;

      // Scan for clusters of reddish/orange pixels (R > 140, G in 50-120, B < 80)
      for (let y = 10; y < img.height - 10; y += 2) {
        for (let x = 20; x < img.width - 20; x += 2) {
          const idx = (y * img.width + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          if (r > 140 && g > 40 && g < 130 && b < 80) {
            // Check neighboring density
            let density = 0;
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                const nIdx = ((y + dy) * img.width + (x + dx)) * 4;
                if (data[nIdx] > 130) density++;
              }
            }
            if (density > bestScore) {
              bestScore = density;
              bestX = x;
              bestY = y;
            }
          }
        }
      }

      if (bestScore >= 8) {
        return {
          x: Math.round((bestX / 160) * 100),
          y: Math.round((bestY / 120) * 100),
        };
      }
    } catch (e) {}

    return null;
  }

  /**
   * Process a single video frame using ultra-lightweight optical flow across Zone A and Zone B.
   * Execution time is typically < 2.5ms.
   */
  public processFrame(
    video: HTMLVideoElement,
    rim: RimCalibration,
    nowMs: number
  ): AutoBasketVerdict | null {
    if (nowMs < this.cooldownUntilMs) {
      this.zoneAActive = false;
      this.zoneBActive = false;
      return null;
    }

    if (!video || !this.roiCanvas || !this.roiCtx || video.readyState < 2) {
      return null;
    }

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;

    // Rim box bounding box coordinates in video space
    const rimCenterX = (rim.x / 100) * vw;
    const rimCenterY = (rim.y / 100) * vh;
    const rimRadiusPx = (rim.radius / 100) * vw;

    const roiW = Math.max(40, rimRadiusPx * 2.2);
    const roiH = Math.max(50, rimRadiusPx * 2.8);
    const roiX = Math.max(0, rimCenterX - roiW / 2);
    const roiY = Math.max(0, rimCenterY - roiH * 0.4);

    try {
      // Draw cropped ROI onto 64x80 buffer
      this.roiCtx.drawImage(video, roiX, roiY, roiW, roiH, 0, 0, 64, 80);
      const imgData = this.roiCtx.getImageData(0, 0, 64, 80);
      const curData = imgData.data;

      if (!this.prevFrameData || this.prevFrameData.length !== curData.length) {
        this.prevFrameData = new Uint8ClampedArray(curData);
        return null;
      }

      // Compute motion in Zone A (Top half: y = 0 to 40) vs Zone B (Bottom half: y = 41 to 80)
      let motionZoneA = 0;
      let motionZoneB = 0;
      let warmPixelsZoneA = 0;
      let warmPixelsZoneB = 0;

      for (let y = 0; y < 80; y++) {
        for (let x = 0; x < 64; x++) {
          const i = (y * 64 + x) * 4;
          const r = curData[i];
          const g = curData[i + 1];
          const b = curData[i + 2];

          const pr = this.prevFrameData[i];
          const pg = this.prevFrameData[i + 1];
          const pb = this.prevFrameData[i + 2];

          const diff = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
          const isWarmBall = r > 120 && g > 45 && b < 100;

          if (diff > 45) {
            if (y < 40) {
              motionZoneA++;
              if (isWarmBall) warmPixelsZoneA++;
            } else {
              motionZoneB++;
              if (isWarmBall) warmPixelsZoneB++;
            }
          }
        }
      }

      // Update baseline frame
      this.prevFrameData.set(curData);

      // Micro-telemetry flags
      const isMotionA = motionZoneA >= 22 || warmPixelsZoneA >= 10;
      const isMotionB = motionZoneB >= 24 || warmPixelsZoneB >= 12;

      this.zoneAActive = isMotionA;
      this.zoneBActive = isMotionB;

      // State Machine Logic
      if (this.state === 'IDLE') {
        if (isMotionA && !isMotionB) {
          // Ball entered upper rim cylinder
          this.state = 'BALL_AT_RIM';
          this.zoneATriggerMs = nowMs;
        }
      } else if (this.state === 'BALL_AT_RIM') {
        const elapsed = nowMs - this.zoneATriggerMs;

        // Condition 1: Automatic Make (Zone B triggered within 100ms - 750ms)
        if (isMotionB && elapsed >= 100 && elapsed <= 750) {
          this.state = 'COOLDOWN';
          this.cooldownUntilMs = nowMs + 1800; // 1.8s cooldown
          return {
            isMake: true,
            confidence: 0.92,
            timestampMs: nowMs,
            entryDurationMs: elapsed,
          };
        }

        // Condition 2: Automatic Miss (Ball hit Zone A but never passed Zone B downward after 850ms)
        if (elapsed > 850) {
          this.state = 'COOLDOWN';
          this.cooldownUntilMs = nowMs + 1500; // 1.5s cooldown
          return {
            isMake: false,
            confidence: 0.85,
            timestampMs: nowMs,
            entryDurationMs: elapsed,
          };
        }
      }
    } catch (e) {
      // Ignore transient canvas exception
    }

    return null;
  }
}

export const autoBasketDetector = new AutoBasketDetector();
