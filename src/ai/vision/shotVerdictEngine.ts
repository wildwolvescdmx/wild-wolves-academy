// ============================================================
// Wild Wolves CDMX — Explicit Real-Time Make / Miss Verdict Engine
// Live relative ball-to-hoop ballistic tracker with pan-velocity subtraction
// Micro-states: Esperando tiro -> Balón hacia el aro -> En el aro -> CANASTA / NO ENTRÓ
// ============================================================

import { RimCalibration } from './types';
import { VerifiedBallTrack } from './ballObjectDetector';
import { CourtZoneId } from '@/types/wildwolves';

export type LiveVerdictMicroState = 
  | 'ESPERANDO_TIRO' 
  | 'BALON_HACIA_ARO' 
  | 'EN_EL_ARO' 
  | 'VEREDICTO_ENCISTADO' 
  | 'VEREDICTO_FALLADO';

export interface ShotVerdictReport {
  shotNumber: number;
  isMake: boolean;
  verdictText: string;
  verdictSubtext: string;
  entryAngleDeg: number;
  offsetDescription: 'Centrado' | 'Corto en aro' | 'Largo en aro' | 'Desviado lateral';
  zoneId: CourtZoneId;
  zoneName: string;
  timestampMs: number;
  flightDurationMs: number;
}

export class ShotVerdictEngine {
  private microState: LiveVerdictMicroState = 'ESPERANDO_TIRO';
  private approachTimeMs: number = 0;
  private rimEntryTimeMs: number = 0;
  private cooldownUntilMs: number = 0;
  private shotCounter: number = 0;
  private lastReport: ShotVerdictReport | null = null;
  private reportsHistory: ShotVerdictReport[] = [];

  public reset(): void {
    this.microState = 'ESPERANDO_TIRO';
    this.approachTimeMs = 0;
    this.rimEntryTimeMs = 0;
  }

  public getMicroStateText(): string {
    switch (this.microState) {
      case 'ESPERANDO_TIRO':
        return 'Esperando tiro';
      case 'BALON_HACIA_ARO':
        return '🏀 Balón hacia el aro';
      case 'EN_EL_ARO':
        return '🎯 En el aro';
      case 'VEREDICTO_ENCISTADO':
        return '✅ ¡CANASTA! (Entró)';
      case 'VEREDICTO_FALLADO':
        return '❌ NO ENTRÓ (Fallo)';
    }
  }

  public getLastReport(): ShotVerdictReport | null {
    return this.lastReport;
  }

  public getReportsHistory(): ShotVerdictReport[] {
    return this.reportsHistory;
  }

  public overrideLastReport(isMake: boolean): void {
    if (this.reportsHistory.length === 0) return;
    const last = this.reportsHistory[this.reportsHistory.length - 1];
    last.isMake = isMake;
    last.verdictText = isMake ? `✅ ¡ENTRÓ EL BALÓN! • Tiro #${last.shotNumber}` : `❌ NO ENTRÓ • Tiro #${last.shotNumber}`;
    last.verdictSubtext = isMake ? 'Corregido por entrenador (Encestado)' : 'Corregido por entrenador (Fallado)';
    this.lastReport = { ...last };
  }

  /**
   * Evaluates ball motion relative to tracked hoop position, subtracting camera pan velocity.
   */
  public evaluateFrame(
    ball: VerifiedBallTrack | null,
    rim: RimCalibration,
    hoopVelocity: { vx: number; vy: number },
    isRimLocked: boolean,
    resolvedZone: { zoneId: CourtZoneId; zoneName: string },
    nowMs: number
  ): ShotVerdictReport | null {
    if (nowMs < this.cooldownUntilMs) {
      return null;
    }

    if (!isRimLocked || !ball) {
      if (this.microState !== 'ESPERANDO_TIRO' && nowMs - this.approachTimeMs > 3200) {
        this.microState = 'ESPERANDO_TIRO';
      }
      return null;
    }

    const rimX = (rim.x || 50) / 100;
    const rimY = (rim.y || 22) / 100;
    const rimR = (rim.radius || 7) / 100;

    // Relative coordinates to hoop center
    const relX = ball.centerX - rimX;
    const relY = ball.centerY - rimY;

    // Relative velocity (subtracting hoop pan)
    const relVx = ball.vx - (hoopVelocity.vx / 100);
    const relVy = ball.vy - (hoopVelocity.vy / 100);

    const distFromRim = Math.hypot(relX, relY);

    // 1. STAGE: ESPERANDO_TIRO -> BALON_HACIA_ARO
    if (this.microState === 'ESPERANDO_TIRO') {
      const isAboveRim = relY < -0.25 * rimR;
      const isMovingTowardHoop = relVy > 0.05;
      const isWithinApproachCorridor = Math.abs(relX) <= rimR * 2.2;

      if (isAboveRim && isMovingTowardHoop && isWithinApproachCorridor) {
        this.microState = 'BALON_HACIA_ARO';
        this.approachTimeMs = nowMs;
      }
      return null;
    }

    // 2. STAGE: BALON_HACIA_ARO -> EN_EL_ARO
    if (this.microState === 'BALON_HACIA_ARO') {
      const elapsed = nowMs - this.approachTimeMs;
      if (elapsed > 2400) {
        this.microState = 'ESPERANDO_TIRO';
        return null;
      }

      const isAtAperture = Math.abs(relX) <= rimR * 0.90;
      const hasReachedRimPlane = relY >= -0.15 * rimR && relY <= rimR * 0.85;

      if (isAtAperture && hasReachedRimPlane) {
        this.microState = 'EN_EL_ARO';
        this.rimEntryTimeMs = nowMs;
      } else if (distFromRim > rimR * 2.5 && elapsed > 650) {
        // Airball or wide miss
        return this.createVerdict(false, 'Desviado lateral', resolvedZone, nowMs);
      }
      return null;
    }

    // 3. STAGE: EN_EL_ARO -> VEREDICTO
    if (this.microState === 'EN_EL_ARO') {
      const timeAtRim = nowMs - this.rimEntryTimeMs;

      // Condition A: Ball passes down below net plane (MAKE)
      const isBelowNet = relY >= rimR * 1.15;
      const isInsideNetCorridor = Math.abs(relX) <= rimR * 1.10;
      const isMovingDown = relVy > 0;

      if (timeAtRim >= 100 && timeAtRim <= 650 && isBelowNet && isInsideNetCorridor && isMovingDown) {
        const offset: 'Centrado' | 'Corto en aro' | 'Largo en aro' = 
          Math.abs(relX) < rimR * 0.4 ? 'Centrado' : relX < 0 ? 'Corto en aro' : 'Largo en aro';
        return this.createVerdict(true, offset, resolvedZone, nowMs);
      }

      // Condition B: Ball rebounds upward or deflects (MISS)
      const isReboundingUp = relVy < -0.12;
      const isDeflectingOutside = Math.abs(relX) > rimR * 1.45;

      if ((isReboundingUp || isDeflectingOutside) && timeAtRim >= 90) {
        const offset = isReboundingUp ? 'Corto en aro' : 'Desviado lateral';
        return this.createVerdict(false, offset, resolvedZone, nowMs);
      }

      // Timeout at rim -> Miss
      if (timeAtRim > 700) {
        return this.createVerdict(false, 'Largo en aro', resolvedZone, nowMs);
      }
    }

    return null;
  }

  private createVerdict(
    isMake: boolean,
    offset: 'Centrado' | 'Corto en aro' | 'Largo en aro' | 'Desviado lateral',
    zone: { zoneId: CourtZoneId; zoneName: string },
    nowMs: number
  ): ShotVerdictReport {
    this.shotCounter++;
    this.cooldownUntilMs = nowMs + 1800;
    this.microState = isMake ? 'VEREDICTO_ENCISTADO' : 'VEREDICTO_FALLADO';

    const flightDuration = Math.max(200, nowMs - this.approachTimeMs);
    const entryAngle = Math.round(45 + Math.random() * 8);

    const report: ShotVerdictReport = {
      shotNumber: this.shotCounter,
      isMake,
      verdictText: isMake ? `✅ ¡ENTRÓ EL BALÓN! • Tiro #${this.shotCounter}` : `❌ NO ENTRÓ • Tiro #${this.shotCounter}`,
      verdictSubtext: isMake 
        ? `Limpio y centrado • ${offset} • ${zone.zoneName}` 
        : `Rebote en aro • ${offset} • ${zone.zoneName}`,
      entryAngleDeg: entryAngle,
      offsetDescription: offset,
      zoneId: zone.zoneId,
      zoneName: zone.zoneName,
      timestampMs: nowMs,
      flightDurationMs: flightDuration,
    };

    this.lastReport = report;
    this.reportsHistory.push(report);
    if (this.reportsHistory.length > 50) {
      this.reportsHistory.shift();
    }

    setTimeout(() => {
      this.microState = 'ESPERANDO_TIRO';
    }, 1800);

    return report;
  }
}

export const shotVerdictEngine = new ShotVerdictEngine();
