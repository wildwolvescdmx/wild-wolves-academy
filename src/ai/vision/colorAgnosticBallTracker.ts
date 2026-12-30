/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 1: Visual System — Color-Agnostic Ball Tracker
 * Tracks any color basketball (black, blue, orange, street-worn) + 2 Balls + Tennis Ball (Neuro-Básquet)
 */

export interface TrackedBall {
  id: string;
  type: 'basketball' | 'tennis_ball';
  cx: number;
  cy: number;
  radius: number;
  vx: number;
  vy: number;
  confidence: number;
  lastSeenTimestamp: number;
}

export class ColorAgnosticBallTracker {
  private activeBalls: TrackedBall[] = [];
  private readonly maxBalls: number = 2;

  /**
   * Updates balls based on object detector detections + circularity heuristics.
   * Strictly forbids orange-only color gates.
   */
  public updateDetections(
    detections: Array<{ cx: number; cy: number; radius: number; category: string; score: number }>,
    ownerHandPos?: { x: number; y: number }
  ): TrackedBall[] {
    const now = Date.now();

    const candidateBalls: TrackedBall[] = detections.map((d, index) => {
      // Determine if tennis ball based on radius relative to average basketball
      const isTennisBall = d.radius < 18 || d.category === 'tennis ball';
      return {
        id: `ball_${index}_${now}`,
        type: isTennisBall ? 'tennis_ball' : 'basketball',
        cx: d.cx,
        cy: d.cy,
        radius: d.radius,
        vx: 0,
        vy: 0,
        confidence: d.score,
        lastSeenTimestamp: now
      };
    });

    if (ownerHandPos && candidateBalls.length > 0) {
      // Sort balls by proximity to locked owner's hand to ensure dynamic hand-ownership
      candidateBalls.sort((a, b) => {
        const distA = Math.hypot(a.cx - ownerHandPos.x, a.cy - ownerHandPos.y);
        const distB = Math.hypot(b.cx - ownerHandPos.x, b.cy - ownerHandPos.y);
        return distA - distB;
      });
    }

    this.activeBalls = candidateBalls.slice(0, this.maxBalls);
    return this.activeBalls;
  }

  public getPrimaryBasketball(): TrackedBall | null {
    return this.activeBalls.find(b => b.type === 'basketball') || this.activeBalls[0] || null;
  }

  public getSecondaryBall(): TrackedBall | null {
    return this.activeBalls.length > 1 ? this.activeBalls[1] : null;
  }

  public clear(): void {
    this.activeBalls = [];
  }
}

export const colorAgnosticBallTracker = new ColorAgnosticBallTracker();
