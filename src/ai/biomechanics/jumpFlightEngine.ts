/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 2: Musculoskeletal System — Bosco Jump & Hang-Time Engine
 * Scientific Flight-Time Equation: h = ((9.81 * t^2) / 8) * 100 in cm
 */

export interface JumpMeasurement {
  jumpHeightCm: number;
  hangTimeSec: number;
  hangTimeMs: number;
  takeoffTimestamp: number;
  landingTimestamp: number;
  takeoffFrameIndex?: number;
  landingFrameIndex?: number;
  landingKneeValgusDetected: boolean;
  landingSafetyNoteES: string;
}

export class JumpFlightEngine {
  private static readonly G_ACCELERATION = 9.81; // m/s^2

  /**
   * Calculates jump height in cm using Bosco's flight-time formula.
   * h = ((g * t^2) / 8) * 100
   * @param flightTimeSec Time in the air between takeoff and landing in seconds
   */
  public static calculateJumpHeight(flightTimeSec: number): number {
    if (flightTimeSec <= 0) return 0;
    const heightMeters = (this.G_ACCELERATION * Math.pow(flightTimeSec, 2)) / 8;
    return Math.round(heightMeters * 100 * 10) / 10;
  }

  /**
   * Evaluates landing safety based on knee vs ankle position (Knee Valgus alert)
   * MediaPipe Pose landmarks:
   * Left Knee: 25, Right Knee: 26, Left Ankle: 27, Right Ankle: 28
   */
  public static evaluateLandingValgus(
    landingLandmarks: Array<{ x: number; y: number; z?: number }>
  ): { valgusDetected: boolean; safetyNoteES: string } {
    if (!landingLandmarks || landingLandmarks.length < 29) {
      return { valgusDetected: false, safetyNoteES: 'Aterrizaje completado' };
    }

    const leftKnee = landingLandmarks[25];
    const rightKnee = landingLandmarks[26];
    const leftAnkle = landingLandmarks[27];
    const rightAnkle = landingLandmarks[28];

    const kneeDistance = Math.abs(leftKnee.x - rightKnee.x);
    const ankleDistance = Math.abs(leftAnkle.x - rightAnkle.x);

    // Valgus: knees collapse inward narrower than ankles
    const valgusDetected = kneeDistance < ankleDistance * 0.72;

    return {
      valgusDetected,
      safetyNoteES: valgusDetected
        ? '⚠️ Alerta de Rodillas: Evita el colapso hacia adentro al aterrizar para proteger tus meniscos y LCA.'
        : '✅ Aterrizaje Estable: Rodillas alineadas sobre los pies, amortiguación óptima.'
    };
  }

  /**
   * Processes a sequence of pose frames to find takeoff and landing frames
   */
  public static analyzeJumpSequence(
    frames: Array<{ timestamp: number; landmarks: any[] }>
  ): JumpMeasurement | null {
    if (frames.length < 5) return null;

    // Detect lowest ankle Y position (highest on screen) as peak flight
    let lowestGroundDistance = Infinity;
    let takeoffIdx = 0;
    let landingIdx = frames.length - 1;

    for (let i = 1; i < frames.length - 1; i++) {
      const anklesY = (frames[i].landmarks[27]?.y + frames[i].landmarks[28]?.y) / 2 || 0.8;
      if (anklesY < lowestGroundDistance) {
        lowestGroundDistance = anklesY;
      }
    }

    // Baseline floor estimate from first frame
    const floorY = (frames[0].landmarks[27]?.y + frames[0].landmarks[28]?.y) / 2 || 0.85;

    for (let i = 0; i < frames.length; i++) {
      const currentY = (frames[i].landmarks[27]?.y + frames[i].landmarks[28]?.y) / 2 || floorY;
      if (currentY < floorY - 0.04 && takeoffIdx === 0) {
        takeoffIdx = Math.max(0, i - 1);
      }
      if (takeoffIdx > 0 && currentY >= floorY - 0.02 && i > takeoffIdx + 2) {
        landingIdx = i;
        break;
      }
    }

    const takeoffTime = frames[takeoffIdx].timestamp;
    const landingTime = frames[landingIdx].timestamp;
    const flightTimeSec = Math.max(0.1, (landingTime - takeoffTime) / 1000);
    const jumpHeightCm = this.calculateJumpHeight(flightTimeSec);
    const landingEval = this.evaluateLandingValgus(frames[landingIdx].landmarks);

    return {
      jumpHeightCm,
      hangTimeSec: Math.round(flightTimeSec * 100) / 100,
      hangTimeMs: Math.round(flightTimeSec * 1000),
      takeoffTimestamp: takeoffTime,
      landingTimestamp: landingTime,
      takeoffFrameIndex: takeoffIdx,
      landingFrameIndex: landingIdx,
      landingKneeValgusDetected: landingEval.valgusDetected,
      landingSafetyNoteES: landingEval.safetyNoteES
    };
  }
}
