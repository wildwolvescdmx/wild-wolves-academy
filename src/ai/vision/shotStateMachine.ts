// ============================================================
// Wild Wolves CDMX — Gate 4: Strict 4-Stage Ballistic Shot State Machine
// 1. APPROACH -> 2. RIM_ENTRY -> 3. NET_PASS vs MISS -> 4. COOLDOWN (1800ms)
// Zero false triggers on walls, furniture or ambient movements
// ============================================================

import { RimCalibration } from './types';
import { VerifiedBallTrack } from './ballObjectDetector';
import { CourtZoneId } from '@/types/wildwolves';

export type BallisticShotStage = 'IDLE' | 'APPROACH' | 'RIM_ENTRY' | 'COOLDOWN';

export interface BallisticVerdict {
  isMake: boolean;
  zoneId: CourtZoneId;
  zoneName: string;
  confidence: number;
  timestampMs: number;
  flightDurationMs: number;
}

export class BallisticShotStateMachine {
  private stage: BallisticShotStage = 'IDLE';
  private approachTimestampMs: number = 0;
  private rimEntryTimestampMs: number = 0;
  private cooldownUntilMs: number = 0;
  private lastHumanShooterTimeMs: number = 0;

  public reset(): void {
    this.stage = 'IDLE';
    this.approachTimestampMs = 0;
    this.rimEntryTimestampMs = 0;
  }

  public notifyValidShooterMotion(nowMs: number): void {
    this.lastHumanShooterTimeMs = nowMs;
  }

  public getStage(): BallisticShotStage {
    return this.stage;
  }

  /**
   * Main ballistic 4-stage processor.
   * STRICT RULES:
   * 1. Hoop MUST be armed (`isRimArmed === true`).
   * 2. Camera MUST be stable (`isCameraStable === true`).
   * 3. Requires a verified 'sports ball' track.
   * 4. Sequential progression:
   *    - APPROACH: Ball above rim (ballY < rimY - rimRadius * 0.25) moving downward (vy > 0).
   *    - RIM_ENTRY: Crosses horizontal aperture (|ballX - rimX| <= rimRadius * 0.85) and transitions to ballY >= rimY.
   *    - NET_PASS (MAKE): Exits below rim + rimRadius * 1.25 within 120ms - 550ms moving downward.
   *    - MISS: Deflects upward (vy < 0) or rebounds away without net pass within 600ms.
   */
  public update(
    ball: VerifiedBallTrack | null,
    rim: RimCalibration,
    isRimArmed: boolean,
    isCameraStable: boolean,
    resolvedZone: { zoneId: CourtZoneId; zoneName: string },
    nowMs: number
  ): BallisticVerdict | null {
    if (nowMs < this.cooldownUntilMs) {
      return null;
    }

    // Gate: Must be armed and camera stable
    if (!isRimArmed || !isCameraStable || !ball) {
      if (this.stage !== 'IDLE' && nowMs - this.approachTimestampMs > 3500) {
        this.stage = 'IDLE';
      }
      return null;
    }

    const rimX = (rim.x || 50) / 100;
    const rimY = (rim.y || 22) / 100;
    const rimRadius = ((rim.radius || 7) / 100);

    const distFromRim = Math.hypot(ball.centerX - rimX, ball.centerY - rimY);

    // 1. STAGE: IDLE -> APPROACH
    if (this.stage === 'IDLE') {
      const isAboveRim = ball.centerY < rimY - rimRadius * 0.25;
      const isMovingDown = ball.vy > 0;
      const isWithinHorizontalCorridor = Math.abs(ball.centerX - rimX) <= rimRadius * 1.8;

      if (isAboveRim && isMovingDown && isWithinHorizontalCorridor) {
        this.stage = 'APPROACH';
        this.approachTimestampMs = nowMs;
      }
      return null;
    }

    // 2. STAGE: APPROACH -> RIM_ENTRY
    if (this.stage === 'APPROACH') {
      const approachElapsed = nowMs - this.approachTimestampMs;
      if (approachElapsed > 2500) {
        this.stage = 'IDLE';
        return null;
      }

      const isAtAperture = Math.abs(ball.centerX - rimX) <= rimRadius * 0.85;
      const hasCrossedRimPlane = ball.centerY >= rimY && ball.centerY <= rimY + rimRadius * 0.9;

      if (isAtAperture && hasCrossedRimPlane) {
        this.stage = 'RIM_ENTRY';
        this.rimEntryTimestampMs = nowMs;
      } else if (distFromRim > rimRadius * 2.2 && approachElapsed > 700) {
        // Airball or wide miss before reaching rim aperture
        this.stage = 'COOLDOWN';
        this.cooldownUntilMs = nowMs + 1800;
        return {
          isMake: false,
          zoneId: resolvedZone.zoneId,
          zoneName: resolvedZone.zoneName,
          confidence: 0.80,
          timestampMs: nowMs,
          flightDurationMs: approachElapsed,
        };
      }
      return null;
    }

    // 3. STAGE: RIM_ENTRY -> NET_PASS (MAKE) vs MISS
    if (this.stage === 'RIM_ENTRY') {
      const timeSinceRimEntry = nowMs - this.rimEntryTimestampMs;

      // Condition A: Clean Net Pass (MAKE)
      const isBelowNetPlane = ball.centerY >= rimY + rimRadius * 1.25;
      const isInsideNetCorridor = Math.abs(ball.centerX - rimX) <= rimRadius * 1.05;
      const isMovingDown = ball.vy > 0;

      if (
        timeSinceRimEntry >= 120 &&
        timeSinceRimEntry <= 550 &&
        isBelowNetPlane &&
        isInsideNetCorridor &&
        isMovingDown
      ) {
        this.stage = 'COOLDOWN';
        this.cooldownUntilMs = nowMs + 1800;
        const totalDuration = nowMs - this.approachTimestampMs;
        this.reset();
        return {
          isMake: true,
          zoneId: resolvedZone.zoneId,
          zoneName: resolvedZone.zoneName,
          confidence: 0.92,
          timestampMs: nowMs,
          flightDurationMs: totalDuration,
        };
      }

      // Condition B: Rebound / Deflection (MISS)
      const isReboundingUp = ball.vy < -0.15;
      const isDeflectingFar = Math.abs(ball.centerX - rimX) > rimRadius * 1.5;

      if ((isReboundingUp || isDeflectingFar) && timeSinceRimEntry >= 80) {
        this.stage = 'COOLDOWN';
        this.cooldownUntilMs = nowMs + 1800;
        const totalDuration = nowMs - this.approachTimestampMs;
        this.reset();
        return {
          isMake: false,
          zoneId: resolvedZone.zoneId,
          zoneName: resolvedZone.zoneName,
          confidence: 0.88,
          timestampMs: nowMs,
          flightDurationMs: totalDuration,
        };
      }

      // Timeout on rim entry without clean pass: count as miss
      if (timeSinceRimEntry > 600) {
        this.stage = 'COOLDOWN';
        this.cooldownUntilMs = nowMs + 1800;
        const totalDuration = nowMs - this.approachTimestampMs;
        this.reset();
        return {
          isMake: false,
          zoneId: resolvedZone.zoneId,
          zoneName: resolvedZone.zoneName,
          confidence: 0.82,
          timestampMs: nowMs,
          flightDurationMs: totalDuration,
        };
      }
    }

    return null;
  }
}

export const ballisticShotStateMachine = new BallisticShotStateMachine();
