// ============================================================
// Wild Wolves CDMX — Shot Detection State Machine & Hybrid Classifier
// Strict 3-Stage State Machine: READY -> RELEASE_DETECTED -> RIM_NET_SCAN
// Seamlessly fuses with shotPhysicsEngine.ts
// Headquarters: Deportivo Carmen Serdán, CDMX
// ============================================================

import { Landmark33, NormalizedPoint, ObjectDetectionBox, RimCalibration } from './types';
import { calculateJointAngle } from './mediapipeService';
import { 
  SHOT_CONSTANTS, 
  ZONE_PHYSICS_PRESETS, 
  calculateIdealReleaseAngleDeg, 
  calculateReleaseHeightM,
  resolveShooterHeightM 
} from '../shotPhysicsEngine';
import { CourtZoneId, AthleteDNA } from '@/types/wildwolves';

export type ShotDetectorState = 'READY' | 'RELEASE_DETECTED' | 'RIM_NET_SCAN' | 'COOLDOWN';

export interface ShotBiomechanicalPosture {
  kneeAngleDeg: number;
  elbowAngleDeg: number;
  isKneeValgusDetected: boolean;
  isOptimalKneeBend: boolean; // 105° - 125°
  isOptimalElbowSet: boolean; // 85° - 95°
  landingStabilityScore: number; // 0 - 100
}

export interface ShotDetectionEvent {
  isMake: boolean;
  state: ShotDetectorState;
  zoneId: CourtZoneId;
  zoneName: string;
  detectedReleaseAngleDeg: number;
  idealReleaseAngleDeg: number;
  angleDeltaDeg: number;
  posture: ShotBiomechanicalPosture;
  audioVoiceCue: string;
  timestampMs: number;
  wasAutoDetected: boolean;
  confidence: number;
}

export class HybridShotDetector {
  private state: ShotDetectorState = 'READY';
  private releaseTimestampMs = 0;
  private cooldownUntilMs = 0;
  private maxFlightWindowMs = 3500; // 3.5-second flight window
  private rimEntryTimestampMs = 0;
  private hasRimEntryDetected = false;

  // Stored release telemetry
  private lockedZoneId: CourtZoneId = 'paint';
  private lockedZoneName: string = 'Línea de Tiro Libre';
  private detectedReleaseAngleDeg: number = 50;
  private lastWristY: number | null = null;
  private lastWristTimestampMs: number = 0;
  private lastShooterPosture: ShotBiomechanicalPosture = {
    kneeAngleDeg: 115,
    elbowAngleDeg: 90,
    isKneeValgusDetected: false,
    isOptimalKneeBend: true,
    isOptimalElbowSet: true,
    landingStabilityScore: 92,
  };

  public getState(): ShotDetectorState {
    return this.state;
  }

  public reset(): void {
    this.state = 'READY';
    this.releaseTimestampMs = 0;
    this.rimEntryTimestampMs = 0;
    this.hasRimEntryDetected = false;
    this.lastWristY = null;
  }

  /**
   * Evaluates shooter posture from 33-point landmarks.
   * Checks knee flexion (105°-125°), elbow (85°-95°), and knee valgus for femenil athletes.
   */
  public evaluatePosture(
    landmarks: Landmark33[],
    isFemenil: boolean = false
  ): ShotBiomechanicalPosture {
    if (!landmarks || landmarks.length < 29) {
      return this.lastShooterPosture;
    }

    // Knee Angles: Hip (23/24), Knee (25/26), Ankle (27/28)
    const leftKnee = calculateJointAngle(landmarks[23], landmarks[25], landmarks[27]);
    const rightKnee = calculateJointAngle(landmarks[24], landmarks[26], landmarks[28]);
    const kneeAngleDeg = Math.round((leftKnee + rightKnee) / 2) || 118;

    // Shooting arm selection
    const isRightArmHigher = landmarks[16].y < landmarks[15].y;
    const elbowAngleDeg = isRightArmHigher
      ? Math.round(calculateJointAngle(landmarks[12], landmarks[14], landmarks[16]))
      : Math.round(calculateJointAngle(landmarks[11], landmarks[13], landmarks[15]));

    // Knee Valgus Detection: distance between knees vs distance between ankles
    const kneeDistX = Math.abs(landmarks[25].x - landmarks[26].x);
    const ankleDistX = Math.abs(landmarks[27].x - landmarks[28].x);
    // If knees collapse inward relative to ankles
    const valgusRatio = ankleDistX > 0.04 ? kneeDistX / ankleDistX : 1.0;
    const isKneeValgusDetected = isFemenil ? valgusRatio < 0.78 : valgusRatio < 0.70;

    // Landing / base lateral stability
    const midShoulderX = (landmarks[11].x + landmarks[12].x) / 2;
    const midAnkleX = (landmarks[27].x + landmarks[28].x) / 2;
    const balanceScore = Math.max(0, Math.min(100, Math.round(100 - Math.abs(midShoulderX - midAnkleX) * 350)));

    const posture: ShotBiomechanicalPosture = {
      kneeAngleDeg,
      elbowAngleDeg,
      isKneeValgusDetected,
      isOptimalKneeBend: kneeAngleDeg >= 105 && kneeAngleDeg <= 128,
      isOptimalElbowSet: elbowAngleDeg >= 82 && elbowAngleDeg <= 98,
      landingStabilityScore: balanceScore,
    };

    this.lastShooterPosture = posture;
    return posture;
  }

  /**
   * Main state machine frame processor.
   * Runs sequentially:
   * 1. READY: Watches shooter wrist elevation & rapid elbow extension.
   * 2. RELEASE_DETECTED: Locks court zone and monitors ball flight window (3.5s).
   * 3. RIM_NET_SCAN: Detects rim entry and net exit (120-650ms) to classify Make vs Miss.
   * 4. COOLDOWN: 2.0s cooldown preventing duplicate count.
   */
  public processFrame(
    landmarks: Landmark33[] | null,
    ballBox: ObjectDetectionBox | null,
    rim: RimCalibration,
    currentZoneId: CourtZoneId,
    currentZoneName: string,
    athleteDna: Partial<AthleteDNA> | undefined,
    isFemenil: boolean,
    nowMs: number
  ): ShotDetectionEvent | null {
    if (nowMs < this.cooldownUntilMs) {
      return null;
    }

    // 1. STAGE: READY
    if (this.state === 'READY') {
      if (landmarks && landmarks.length >= 25) {
        this.evaluatePosture(landmarks, isFemenil);

        const isRightArm = landmarks[16].y < landmarks[15].y;
        const wrist = isRightArm ? landmarks[16] : landmarks[15];
        const elbow = isRightArm ? landmarks[14] : landmarks[13];
        const shoulder = isRightArm ? landmarks[12] : landmarks[11];
        const nose = landmarks[0];

        // Trigger: Wrist above head (nose.y) AND rapid upward wrist speed
        if (this.lastWristY !== null && this.lastWristTimestampMs > 0) {
          const dt = Math.max(16, nowMs - this.lastWristTimestampMs);
          const dy = this.lastWristY - wrist.y; // Positive means moving upwards in screen
          const upwardSpeed = (dy / dt) * 1000;

          // Wrist is above nose level AND upward motion is brisk
          if (wrist.y < (nose?.y || 0.4) && upwardSpeed > 0.45) {
            // Rapid elbow extension verification
            const elbowAngle = calculateJointAngle(shoulder, elbow, wrist);
            if (elbowAngle > 115) {
              // Transition to RELEASE_DETECTED
              this.state = 'RELEASE_DETECTED';
              this.releaseTimestampMs = nowMs;
              this.lockedZoneId = currentZoneId;
              this.lockedZoneName = currentZoneName;
              this.hasRimEntryDetected = false;

              // Calculate detected release angle vector from elbow to wrist
              const dx = wrist.x - elbow.x;
              const dyRel = elbow.y - wrist.y;
              let angle = (Math.atan2(dyRel, Math.abs(dx) || 0.001) * 180) / Math.PI;
              if (angle < 35) angle = 45;
              if (angle > 75) angle = 60;
              this.detectedReleaseAngleDeg = Math.round(angle);
            }
          }
        }

        this.lastWristY = wrist.y;
        this.lastWristTimestampMs = nowMs;
      }
      return null;
    }

    // 2. STAGE: RELEASE_DETECTED (3.5s flight window)
    if (this.state === 'RELEASE_DETECTED') {
      const flightDuration = nowMs - this.releaseTimestampMs;

      // Timeout safety: if 3.5s elapsed without reaching rim, reset to READY
      if (flightDuration > this.maxFlightWindowMs) {
        this.state = 'READY';
        return null;
      }

      // Check if ball approaches calibrated rim ROI
      if (ballBox) {
        const ballCenterX = ballBox.x + ballBox.width / 2;
        const ballCenterY = ballBox.y + ballBox.height / 2;

        const rimX = rim.x / 100;
        const rimY = rim.y / 100;
        const rimRadius = (rim.radius / 100) * 1.5;

        const dist = Math.hypot(ballCenterX - rimX, ballCenterY - rimY);

        if (dist <= rimRadius) {
          this.state = 'RIM_NET_SCAN';
          this.rimEntryTimestampMs = nowMs;
          this.hasRimEntryDetected = true;
        }
      }
      return null;
    }

    // 3. STAGE: RIM_NET_SCAN (120ms to 650ms after entry)
    if (this.state === 'RIM_NET_SCAN') {
      const timeInRim = nowMs - this.rimEntryTimestampMs;

      const rimX = rim.x / 100;
      const rimY = rim.y / 100;
      const rimRadius = rim.radius / 100;

      if (ballBox) {
        const ballCenterX = ballBox.x + ballBox.width / 2;
        const ballCenterY = ballBox.y + ballBox.height / 2;

        // Condition A: Ball exits through bottom of rim cylinder within 120ms - 650ms (SWISH / MAKE)
        if (
          timeInRim >= 120 &&
          timeInRim <= 750 &&
          ballCenterY > rimY + rimRadius * 0.4 &&
          Math.abs(ballCenterX - rimX) <= rimRadius * 1.2
        ) {
          return this.finalizeShot(true, nowMs, athleteDna);
        }

        // Condition B: Ball deflects upwards or sharply outside rim cylinder (MISS / REBOUND)
        if (
          ballCenterY < rimY - rimRadius * 0.6 ||
          Math.abs(ballCenterX - rimX) > rimRadius * 2.0
        ) {
          return this.finalizeShot(false, nowMs, athleteDna);
        }
      }

      // Condition C: If time in rim exceeded 650ms
      if (timeInRim > 650) {
        // If ball disappeared downward through net
        const isLikelyMake = ballBox ? (ballBox.y + ballBox.height / 2) >= rimY : true;
        return this.finalizeShot(isLikelyMake, nowMs, athleteDna);
      }
    }

    return null;
  }

  /**
   * Finalizes shot classification, generates physics comparison and natural Mexican Spanish voice cue.
   */
  private finalizeShot(
    isMake: boolean,
    nowMs: number,
    athleteDna?: Partial<AthleteDNA>
  ): ShotDetectionEvent {
    this.state = 'COOLDOWN';
    this.cooldownUntilMs = nowMs + 2000; // Strict 2.0-second cooldown

    // 1. Calculate ideal physics for this athlete and distance
    const heightM = resolveShooterHeightM(athleteDna);
    const releaseHeightM = calculateReleaseHeightM(heightM);
    const zonePreset = ZONE_PHYSICS_PRESETS[this.lockedZoneId] || { distanceM: 4.5, angleDeg: 90 };
    const idealAngle = calculateIdealReleaseAngleDeg(zonePreset.distanceM, releaseHeightM);
    const angleDelta = this.detectedReleaseAngleDeg - idealAngle;

    // 2. Generate energetic Mexican Spanish voice cue
    let voiceCue = '';
    if (isMake) {
      if (Math.abs(angleDelta) <= 3) {
        voiceCue = `¡Canasta perfecta! Parábola exacta a ${this.detectedReleaseAngleDeg} grados.`;
      } else {
        voiceCue = `¡Enceste! Canasta en ${this.lockedZoneName}.`;
      }
    } else {
      if (this.lastShooterPosture.isKneeValgusDetected) {
        voiceCue = 'Tiro fallado. Cuidado con las rodillas, mantén la base alineada al aterrizar.';
      } else if (angleDelta < -4) {
        voiceCue = `Tiro plano. Eleva el lanzamiento, tu arco fue de ${this.detectedReleaseAngleDeg} grados.`;
      } else if (angleDelta > 5) {
        voiceCue = `Tiro muy bombeado. Busca ${idealAngle} grados para mayor profundidad.`;
      } else {
        voiceCue = `Tiro fallado en ${this.lockedZoneName}. Mantén la muñeca firme.`;
      }
    }

    const event: ShotDetectionEvent = {
      isMake,
      state: 'COOLDOWN',
      zoneId: this.lockedZoneId,
      zoneName: this.lockedZoneName,
      detectedReleaseAngleDeg: this.detectedReleaseAngleDeg,
      idealReleaseAngleDeg: idealAngle,
      angleDeltaDeg: angleDelta,
      posture: { ...this.lastShooterPosture },
      audioVoiceCue: voiceCue,
      timestampMs: nowMs,
      wasAutoDetected: true,
      confidence: 0.88,
    };

    // Return to READY after cooldown window in next evaluations
    setTimeout(() => {
      this.state = 'READY';
    }, 2000);

    return event;
  }
}

export const hybridShotDetector = new HybridShotDetector();
