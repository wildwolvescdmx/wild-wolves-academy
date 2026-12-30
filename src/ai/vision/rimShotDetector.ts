import { RimCalibration, ObjectDetectionBox, NormalizedPoint } from './types';
import { alphaCoachEngine } from '../alphaCoachEngine';

export interface ShotResultEvent {
  isMake: boolean;
  confidence: number;
  rimDistanceRatio: number;
  timestampMs: number;
  trajectoryPoints: NormalizedPoint[];
  wasAutoDetected: boolean;
}

export type ShotStateMachineState = 'IDLE' | 'BALL_APPROACH' | 'INSIDE_RIM' | 'EVALUATING';

export class RimShotDetector {
  private calibration: RimCalibration = {
    x: 50, // Percentage
    y: 22,
    radius: 7, // Percentage
    confidenceThreshold: 0.65,
  };

  private state: ShotStateMachineState = 'IDLE';
  private ballTrajectory: { pt: NormalizedPoint; timestampMs: number }[] = [];
  private entryPoint: NormalizedPoint | null = null;
  private entryTimeMs = 0;
  private cooldownUntilMs = 0;

  constructor() {
    // Load initial sensitivity from alphaCoachEngine
    const initialAccuracy = alphaCoachEngine.getCalibrationAccuracy();
    this.calibration.confidenceThreshold = initialAccuracy.sensitivity;
  }

  public getCalibration(): RimCalibration {
    return { ...this.calibration };
  }

  public updateCalibration(partial: Partial<RimCalibration>): void {
    this.calibration = { ...this.calibration, ...partial };
  }

  /**
   * Handle manual coach override (+1 Encestado or Tiro Fallado).
   * Auto-tunes rim confidence threshold and returns new accuracy rating.
   */
  public handleManualOverride(isMake: boolean, wasAiDetected = false): { newAccuracy: number; sensitivity: number } {
    const result = alphaCoachEngine.recordManualOverride(isMake, wasAiDetected);
    this.calibration.confidenceThreshold = result.sensitivity;
    return result;
  }

  /**
   * Process a ball box candidate detected in the current frame.
   * Coordinates are normalized [0, 1].
   */
  public processBallDetection(
    ballBox: ObjectDetectionBox | null,
    nowMs: number
  ): ShotResultEvent | null {
    if (nowMs < this.cooldownUntilMs) {
      return null;
    }

    if (!ballBox) {
      // If we were tracking inside rim and ball disappeared downward, could be a fast swish
      if (this.state === 'INSIDE_RIM' && nowMs - this.entryTimeMs > 180) {
        return this.finishShotEvaluation(true, nowMs, true);
      }
      return null;
    }

    const ballCenter: NormalizedPoint = {
      x: ballBox.x + ballBox.width / 2,
      y: ballBox.y + ballBox.height / 2,
    };

    // Keep rolling trajectory of last 2.5 seconds
    this.ballTrajectory.push({ pt: ballCenter, timestampMs: nowMs });
    if (this.ballTrajectory.length > 60) {
      this.ballTrajectory.shift();
    }

    // Rim center in normalized coordinates
    const rimX = this.calibration.x / 100;
    const rimY = this.calibration.y / 100;
    const rimRadius = this.calibration.radius / 100;

    const dx = ballCenter.x - rimX;
    const dy = ballCenter.y - rimY;
    const distToRim = Math.sqrt(dx * dx + dy * dy);

    switch (this.state) {
      case 'IDLE':
        // Detect ball approaching rim cylinder from above
        if (distToRim <= rimRadius * 1.8 && ballCenter.y < rimY + rimRadius * 0.4) {
          this.state = 'BALL_APPROACH';
          this.entryPoint = ballCenter;
          this.entryTimeMs = nowMs;
        }
        break;

      case 'BALL_APPROACH':
        // Ball enters cylinder
        if (distToRim <= rimRadius) {
          this.state = 'INSIDE_RIM';
          this.entryTimeMs = nowMs;
        } else if (distToRim > rimRadius * 2.5) {
          // Ball veered away without entering rim
          this.state = 'IDLE';
        }
        break;

      case 'INSIDE_RIM': {
        const timeInRim = nowMs - this.entryTimeMs;
        // Check if ball exits downward through bottom of rim (MAKE)
        if (ballCenter.y > rimY + rimRadius * 0.6 && Math.abs(dx) <= rimRadius * 1.1) {
          return this.finishShotEvaluation(true, nowMs, true);
        }

        // Check if ball bounced upward or deflected sharply sideways (MISS)
        if (ballCenter.y < rimY - rimRadius * 0.5 || Math.abs(dx) > rimRadius * 1.5) {
          return this.finishShotEvaluation(false, nowMs, true);
        }

        // Timeout inside rim (after 500ms, evaluate based on vertical displacement)
        if (timeInRim > 450) {
          const isMake = ballCenter.y >= rimY;
          return this.finishShotEvaluation(isMake, nowMs, true);
        }
        break;
      }
    }

    return null;
  }

  private finishShotEvaluation(
    isMake: boolean,
    nowMs: number,
    wasAutoDetected: boolean
  ): ShotResultEvent {
    this.state = 'IDLE';
    this.cooldownUntilMs = nowMs + 1800; // 1.8s cooldown before next shot

    const trajectorySnapshot = this.ballTrajectory.map(t => t.pt);
    this.ballTrajectory = [];
    this.entryPoint = null;

    return {
      isMake,
      confidence: this.calibration.confidenceThreshold,
      rimDistanceRatio: 0,
      timestampMs: nowMs,
      trajectoryPoints: trajectorySnapshot,
      wasAutoDetected,
    };
  }

  public reset(): void {
    this.state = 'IDLE';
    this.ballTrajectory = [];
    this.entryPoint = null;
  }
}

export const rimShotDetector = new RimShotDetector();
