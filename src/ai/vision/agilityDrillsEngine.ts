import { AgilityDrillSession, AgilityTarget, Landmark33 } from './types';
import { courtVoice } from '@/utils/courtVoice';

export class AgilityDrillsEngine {
  private session: AgilityDrillSession = {
    isActive: false,
    score: 0,
    targetCount: 0,
    maxTargets: 10,
    hitCount: 0,
    missedCount: 0,
    currentStreak: 0,
    averageReactionTimeMs: 0,
    bestReactionTimeMs: 9999,
    lastReactionTimeMs: null,
    targets: [],
  };

  private lastSpawnTimeMs = 0;
  private spawnCooldownMs = 1200;

  public startDrill(maxTargets = 10): AgilityDrillSession {
    this.session = {
      isActive: true,
      score: 0,
      targetCount: 0,
      maxTargets,
      hitCount: 0,
      missedCount: 0,
      currentStreak: 0,
      averageReactionTimeMs: 0,
      bestReactionTimeMs: 9999,
      lastReactionTimeMs: null,
      targets: [],
    };
    courtVoice.speak('¡Iniciando drill de agilidad y reacción! Toca los objetivos en pantalla.');
    return { ...this.session };
  }

  public stopDrill(): AgilityDrillSession {
    this.session.isActive = false;
    this.session.targets = [];
    return { ...this.session };
  }

  public getSession(): AgilityDrillSession {
    return { ...this.session };
  }

  /**
   * Update agility targets and check for body landmark collisions.
   * Runs inside the camera rendering loop.
   */
  public update(landmarks: Landmark33[] | null, nowMs: number): {
    session: AgilityDrillSession;
    newHit: AgilityTarget | null;
  } {
    if (!this.session.isActive) {
      return { session: this.session, newHit: null };
    }

    let newHit: AgilityTarget | null = null;

    // Check expiration of active targets
    this.session.targets.forEach(target => {
      if (target.state === 'active' && nowMs - target.spawnTimeMs > target.lifespanMs) {
        target.state = 'expired';
        this.session.missedCount++;
        this.session.currentStreak = 0;
      }
    });

    // Check landmark hits if player is present
    if (landmarks && landmarks.length >= 33) {
      // Limb candidates: Left Wrist (15), Right Wrist (16), Left Ankle (27), Right Ankle (28), Nose (0)
      const touchPoints = [
        { pt: landmarks[15], limb: 'hand' },
        { pt: landmarks[16], limb: 'hand' },
        { pt: landmarks[27], limb: 'foot' },
        { pt: landmarks[28], limb: 'foot' },
      ];

      for (const target of this.session.targets) {
        if (target.state !== 'active') continue;

        for (const touch of touchPoints) {
          if (!touch.pt || (touch.pt.visibility !== undefined && touch.pt.visibility < 0.3)) {
            continue;
          }

          const dx = touch.pt.x - target.x;
          const dy = touch.pt.y - target.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist <= target.radius) {
            // TARGET HIT!
            const reactionTime = Math.round(nowMs - target.spawnTimeMs);
            target.state = 'touched';
            target.touchReactionTimeMs = reactionTime;

            this.session.hitCount++;
            this.session.currentStreak++;
            this.session.lastReactionTimeMs = reactionTime;

            if (reactionTime < this.session.bestReactionTimeMs) {
              this.session.bestReactionTimeMs = reactionTime;
            }

            // Update running average reaction time
            const totalMs = this.session.averageReactionTimeMs * (this.session.hitCount - 1) + reactionTime;
            this.session.averageReactionTimeMs = Math.round(totalMs / this.session.hitCount);

            // Points calculation based on speed
            let points = 50;
            if (reactionTime < 380) {
              points = 100;
            } else if (reactionTime < 550) {
              points = 80;
            } else if (reactionTime < 750) {
              points = 65;
            }
            this.session.score += points;

            courtVoice.playMakeChime();
            newHit = target;
            break;
          }
        }
      }
    }

    // Clean up expired and touched targets after fadeout
    this.session.targets = this.session.targets.filter(
      t => t.state === 'active' || (t.touchReactionTimeMs && nowMs - (t.spawnTimeMs + t.touchReactionTimeMs) < 600)
    );

    // Spawn new target if needed and limits not reached
    const activeCount = this.session.targets.filter(t => t.state === 'active').length;
    if (
      activeCount === 0 &&
      this.session.targetCount < this.session.maxTargets &&
      nowMs - this.lastSpawnTimeMs >= this.spawnCooldownMs
    ) {
      this.spawnNextTarget(nowMs);
    }

    // Check completion of drill session
    if (this.session.targetCount >= this.session.maxTargets && activeCount === 0) {
      this.session.isActive = false;
      courtVoice.speak(
        `¡Drill completado! Puntuación final: ${this.session.score} puntos. Tiempo promedio: ${this.session.averageReactionTimeMs} milisegundos.`
      );
    }

    return { session: { ...this.session }, newHit };
  }

  private spawnNextTarget(nowMs: number): void {
    this.session.targetCount++;
    this.lastSpawnTimeMs = nowMs;

    // Tactical target positions spread around standard frame:
    // Left high (0.22, 0.32), Right high (0.78, 0.32), Left low (0.25, 0.70), Right low (0.75, 0.70), Center high (0.50, 0.25)
    const positions = [
      { x: 0.22, y: 0.32, limb: 'hand' as const },
      { x: 0.78, y: 0.32, limb: 'hand' as const },
      { x: 0.25, y: 0.68, limb: 'foot' as const },
      { x: 0.75, y: 0.68, limb: 'foot' as const },
      { x: 0.50, y: 0.26, limb: 'hand' as const },
      { x: 0.35, y: 0.45, limb: 'any' as const },
      { x: 0.65, y: 0.45, limb: 'any' as const },
    ];

    const pick = positions[Math.floor(Math.random() * positions.length)];
    // Add small random jitter
    const xJitter = (Math.random() - 0.5) * 0.08;
    const yJitter = (Math.random() - 0.5) * 0.08;

    const newTarget: AgilityTarget = {
      id: `target_${nowMs}_${Math.random().toString(36).substring(2, 6)}`,
      x: Math.max(0.15, Math.min(0.85, pick.x + xJitter)),
      y: Math.max(0.20, Math.min(0.80, pick.y + yJitter)),
      radius: 0.09, // 9% radius for comfortable mobile screen touch
      spawnTimeMs: nowMs,
      lifespanMs: 2500, // 2.5s window to touch target
      state: 'active',
      assignedLimb: pick.limb,
    };

    this.session.targets.push(newTarget);
  }
}

export const agilityDrillsEngine = new AgilityDrillsEngine();
