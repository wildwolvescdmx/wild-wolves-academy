// ============================================================
// Wild Wolves CDMX — Referee Whistle Audio Detector
// Web Audio API FFT Analysis (2800 Hz – 4200 Hz sustained for >= 220ms)
// Headquarters: Deportivo Carmen Serdán, CDMX
// ============================================================

export interface WhistleEvent {
  timestampMs: number;
  gameTimeSec: number;
  frequencyHz: number;
  confidence: number;
}

export class WhistleDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private isListening: boolean = false;
  private animFrameId: number | null = null;

  // Detection parameters
  private readonly minFreq = 2800; // Whistle peak range
  private readonly maxFreq = 4200;
  private readonly minSustainedDurationMs = 220; // Must sustain >= 220ms
  private readonly cooldownMs = 3000; // 3-second cooldown between detections

  private whistleStartMs: number = 0;
  private lastWhistleDetectedMs: number = 0;
  private onWhistleCallback: ((event: WhistleEvent) => void) | null = null;

  public async startListening(
    onWhistle: (event: WhistleEvent) => void,
    getCurrentGameSec: () => number
  ): Promise<boolean> {
    if (this.isListening) return true;
    if (typeof window === 'undefined') return false;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return false;

      this.audioCtx = new AudioContextClass();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: true,
        },
        video: false,
      });

      const source = this.audioCtx.createMediaStreamSource(this.micStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.6;
      source.connect(this.analyser);

      this.onWhistleCallback = onWhistle;
      this.isListening = true;

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      const sampleRate = this.audioCtx.sampleRate;
      const hzPerBin = sampleRate / this.analyser.fftSize;

      const minBin = Math.floor(this.minFreq / hzPerBin);
      const maxBin = Math.ceil(this.maxFreq / hzPerBin);

      const checkLoop = () => {
        if (!this.isListening || !this.analyser) return;

        this.analyser.getByteFrequencyData(dataArray);

        // Find max energy in whistle band vs overall background energy
        let whistleBandMax = 0;
        let peakBin = minBin;
        let totalEnergy = 0;

        for (let i = 0; i < bufferLength; i++) {
          const val = dataArray[i];
          totalEnergy += val;
          if (i >= minBin && i <= maxBin && val > whistleBandMax) {
            whistleBandMax = val;
            peakBin = i;
          }
        }

        const avgEnergy = totalEnergy / bufferLength;
        const now = performance.now();

        // Whistle detection criterion: sharp peak > 165 and at least 2.8x average background
        const isWhistleActive = whistleBandMax > 165 && whistleBandMax > avgEnergy * 2.8;

        if (isWhistleActive) {
          if (this.whistleStartMs === 0) {
            this.whistleStartMs = now;
          } else {
            const sustainedDuration = now - this.whistleStartMs;
            if (
              sustainedDuration >= this.minSustainedDurationMs &&
              now - this.lastWhistleDetectedMs >= this.cooldownMs
            ) {
              this.lastWhistleDetectedMs = now;
              this.whistleStartMs = 0;

              if (this.onWhistleCallback) {
                this.onWhistleCallback({
                  timestampMs: Date.now(),
                  gameTimeSec: getCurrentGameSec(),
                  frequencyHz: Math.round(peakBin * hzPerBin),
                  confidence: Math.min(1.0, whistleBandMax / 255),
                });
              }
            }
          }
        } else {
          this.whistleStartMs = 0;
        }

        this.animFrameId = requestAnimationFrame(checkLoop);
      };

      this.animFrameId = requestAnimationFrame(checkLoop);
      return true;
    } catch (err) {
      console.warn('Whistle audio detection unavailable:', err);
      this.stopListening();
      return false;
    }
  }

  public stopListening(): void {
    this.isListening = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      try {
        this.audioCtx.close();
      } catch (e) {}
      this.audioCtx = null;
    }
    this.whistleStartMs = 0;
  }

  public getIsListening(): boolean {
    return this.isListening;
  }
}

export const whistleDetector = new WhistleDetector();
