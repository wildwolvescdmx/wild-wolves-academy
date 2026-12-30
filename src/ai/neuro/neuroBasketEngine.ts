/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 3: Motor & Reflex System — Neuro-Básquet Engine
 * Cognitive Dissociation Drills (1 Ball, 2 Balls, 1 Ball + Tennis Ball, Def. Footwork)
 * Audio/Visual Unpredictable Cues every 1.5s - 3.0s
 */

export type NeuroProgressionLevel = 
  | '1_ball' 
  | '2_balls' 
  | 'ball_plus_tennis' 
  | 'defensive_footwork';

export interface NeuroCue {
  id: string;
  type: 'visual_arrow' | 'color_callout' | 'tactical_voice';
  direction?: 'left' | 'right' | 'forward' | 'retreat';
  color?: 'lime' | 'crimson' | 'sky' | 'amber';
  textES: string;
  voiceCueES: string;
}

export class NeuroBasketEngine {
  private activeLevel: NeuroProgressionLevel = '1_ball';
  private isRunning: boolean = false;
  private intervalTimer: any = null;
  private onCueCallback: ((cue: NeuroCue) => void) | null = null;

  private static readonly CUES_OFFENSE: NeuroCue[] = [
    { id: 'c1', type: 'tactical_voice', direction: 'left', color: 'lime', textES: '¡Cambio por enfrente → Rompe Izquierda!', voiceCueES: '¡Cambio izquierda!' },
    { id: 'c2', type: 'tactical_voice', direction: 'right', color: 'sky', textES: '¡Entre piernas → Ataque Derecho!', voiceCueES: '¡Pierna derecha!' },
    { id: 'c3', type: 'tactical_voice', direction: 'retreat', color: 'amber', textES: '¡Pausa / Hesi → Paso Atrás!', voiceCueES: '¡Pausa y tiro!' },
    { id: 'c4', type: 'tactical_voice', direction: 'forward', color: 'crimson', textES: '¡Por la espalda → Bandeja flotadora!', voiceCueES: '¡Espalda y aro!' }
  ];

  private static readonly CUES_DEFENSE: NeuroCue[] = [
    { id: 'd1', type: 'tactical_voice', direction: 'right', color: 'lime', textES: '¡Cierra derecha → Niega el tiro!', voiceCueES: '¡Cierra derecha!' },
    { id: 'd2', type: 'tactical_voice', direction: 'left', color: 'sky', textES: '¡Deslizamiento defensivo izquierda!', voiceCueES: '¡Paso lateral izquierdo!' },
    { id: 'd3', type: 'tactical_voice', direction: 'retreat', color: 'amber', textES: '¡Finta de tiro → Mantén la base sin saltar!', voiceCueES: '¡No saltes! Base baja.' },
    { id: 'd4', type: 'tactical_voice', direction: 'forward', color: 'crimson', textES: '¡Balón vivo en suelo → Recupera!', voiceCueES: '¡Balón suelto!' }
  ];

  public setLevel(level: NeuroProgressionLevel): void {
    this.activeLevel = level;
  }

  public getLevel(): NeuroProgressionLevel {
    return this.activeLevel;
  }

  public startDrill(onCue: (cue: NeuroCue) => void): void {
    this.stopDrill();
    this.isRunning = true;
    this.onCueCallback = onCue;

    const fireRandomCue = () => {
      if (!this.isRunning) return;
      const cuesPool = this.activeLevel === 'defensive_footwork' ? NeuroBasketEngine.CUES_DEFENSE : NeuroBasketEngine.CUES_OFFENSE;
      const selectedCue = cuesPool[Math.floor(Math.random() * cuesPool.length)];
      
      if (this.onCueCallback) {
        this.onCueCallback(selectedCue);
      }

      // Schedule next unpredictable cue between 1.5s and 3.0s
      const nextDelayMs = Math.floor(Math.random() * 1500) + 1500;
      this.intervalTimer = setTimeout(fireRandomCue, nextDelayMs);
    };

    fireRandomCue();
  }

  public stopDrill(): void {
    this.isRunning = false;
    if (this.intervalTimer) {
      clearTimeout(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  public getStatus(): boolean {
    return this.isRunning;
  }
}

export const neuroBasketEngine = new NeuroBasketEngine();
