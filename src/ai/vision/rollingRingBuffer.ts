import { Landmark33, ObjectDetectionBox, RollingFrame } from './types';

export class RollingRingBuffer {
  private buffer: RollingFrame[] = [];
  private maxDurationMs = 4000; // 4 seconds rolling window
  private maxFrames = 90; // ~22.5 FPS * 4s = 90 frames

  public pushFrame(
    canvasOrVideo: HTMLCanvasElement | HTMLVideoElement,
    landmarks: Landmark33[] | null,
    ballBox: ObjectDetectionBox | null,
    kneeAngleDeg: number,
    elbowAngleDeg: number,
    releaseHeightRatio: number,
    hasPlayer: boolean,
    nowMs: number
  ): void {
    if (typeof window === 'undefined') return;

    let snapshot: ImageData | HTMLCanvasElement | string = '';

    try {
      // Create offscreen miniature canvas snapshot (320x180 or 400x300) for zero-cloud fast memory storage
      const offscreen = document.createElement('canvas');
      offscreen.width = 360;
      offscreen.height = 240;
      const ctx = offscreen.getContext('2d');
      if (ctx) {
        ctx.drawImage(canvasOrVideo, 0, 0, 360, 240);
        snapshot = offscreen;
      }
    } catch (e) {
      // Canvas tainted or unavailable
    }

    const frame: RollingFrame = {
      timestampMs: nowMs,
      imageSnapshot: snapshot,
      landmarks: landmarks ? landmarks.map(l => ({ ...l })) : null,
      ballBox: ballBox ? { ...ballBox } : null,
      kneeAngleDeg,
      elbowAngleDeg,
      releaseHeightRatio,
      hasPlayer,
    };

    this.buffer.push(frame);

    // Evict frames older than 4000ms or exceeding max frame count
    const cutoffTime = nowMs - this.maxDurationMs;
    while (
      this.buffer.length > this.maxFrames ||
      (this.buffer.length > 10 && this.buffer[0].timestampMs < cutoffTime)
    ) {
      this.buffer.shift();
    }
  }

  /**
   * Get all buffered frames in chronological order for 0.5x Slow-Motion Replay.
   */
  public getFramesForReplay(): RollingFrame[] {
    return [...this.buffer];
  }

  public getFrameCount(): number {
    return this.buffer.length;
  }

  public clear(): void {
    this.buffer = [];
  }
}

export const rollingRingBuffer = new RollingRingBuffer();
