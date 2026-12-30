import { FilesetResolver, PoseLandmarker, ObjectDetector } from '@mediapipe/tasks-vision';
import { Landmark33, ObjectDetectionBox, PoseLandmarks33 } from './types';

export interface BiomechanicsAngles {
  kneeAngleDeg: number;
  elbowAngleDeg: number;
  releaseHeightRatio: number;
  balanceScore: number;
  status: string;
  score: number;
}

export interface VisionInferenceResult {
  hasPlayer: boolean;
  landmarks: Landmark33[] | null;
  ballBox: ObjectDetectionBox | null;
  biomechanics: BiomechanicsAngles;
  currentFps: number;
  isThrottled: boolean;
  isBatterySaver: boolean;
  modelLoadStatus: 'idle' | 'downloading' | 'ready' | 'error';
  modelLoadStatusText: string;
}

export class BrowserVisionService {
  private poseLandmarker: PoseLandmarker | null = null;
  private objectDetector: ObjectDetector | null = null;
  private isInitializing = false;
  private isReady = false;
  private activeDelegate: 'GPU' | 'CPU' = 'GPU';

  // Offline caching status
  private modelLoadStatus: 'idle' | 'downloading' | 'ready' | 'error' = 'idle';
  private modelLoadStatusText: string = 'Descargando cerebro visual offline...';

  // Decoupled offscreen AI canvas (320x240) for low-latency inference
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;

  // Landmark EMA smoothing state (alpha = 0.45)
  private smoothedLandmarks: Landmark33[] | null = null;
  private readonly emaAlpha = 0.45;

  // Throttled inference controls & adaptive performance governor
  private lastInferenceTime = 0;
  private targetFps = 20; // 12 to 24 FPS range
  private currentMeasuredFps = 20;
  private frameCount = 0;
  private fpsWindowStart = 0;
  private isBatterySaver = false;
  private consecutiveLongFrames = 0;

  // Cached last valid result for interpolation
  private lastResult: VisionInferenceResult = {
    hasPlayer: false,
    landmarks: null,
    ballBox: null,
    biomechanics: {
      kneeAngleDeg: 0,
      elbowAngleDeg: 0,
      releaseHeightRatio: 0,
      balanceScore: 0,
      status: 'Buscando atleta en duela...',
      score: 0,
    },
    currentFps: 20,
    isThrottled: false,
    isBatterySaver: false,
    modelLoadStatus: 'idle',
    modelLoadStatusText: 'Descargando cerebro visual offline...',
  };

  constructor() {
    if (typeof window !== 'undefined') {
      this.offscreenCanvas = document.createElement('canvas');
      this.offscreenCanvas.width = 320;
      this.offscreenCanvas.height = 240;
      this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: false });
    }
  }

  /**
   * Initialize MediaPipe PoseLandmarker and ObjectDetector with browser Cache Storage support.
   */
  public async initialize(): Promise<boolean> {
    if (this.isReady) return true;
    if (this.isInitializing) return false;
    if (typeof window === 'undefined') return false;

    this.isInitializing = true;
    this.modelLoadStatus = 'downloading';
    this.modelLoadStatusText = 'Descargando cerebro visual offline...';

    try {
      // Load FilesetResolver from jsdelivr CDN
      const wasmFileset = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'
      );

      // Precache model assets in browser Cache Storage if supported
      if ('caches' in window) {
        try {
          const cache = await window.caches.open('wild-wolves-mediapipe-cache-v1');
          const modelUrls = [
            'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
            'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite',
          ];
          await Promise.all(
            modelUrls.map(async url => {
              const match = await cache.match(url);
              if (!match) {
                fetch(url, { mode: 'cors' })
                  .then(res => (res.ok ? cache.put(url, res) : null))
                  .catch(() => {});
              }
            })
          );
        } catch (e) {
          console.warn('Cache storage notice:', e);
        }
      }

      // 1. Try initializing with GPU delegate first
      try {
        this.activeDelegate = 'GPU';
        await this.initModels(wasmFileset, 'GPU');
        this.isReady = true;
        this.isInitializing = false;
        this.modelLoadStatus = 'ready';
        this.modelLoadStatusText = 'Cerebro visual listo sin internet';
        return true;
      } catch (gpuError) {
        console.warn('MediaPipe WebGL (GPU) delegate failed, falling back to CPU:', gpuError);
      }

      // 2. Fallback to CPU delegate
      this.activeDelegate = 'CPU';
      await this.initModels(wasmFileset, 'CPU');
      this.isReady = true;
      this.isInitializing = false;
      this.modelLoadStatus = 'ready';
      this.modelLoadStatusText = 'Cerebro visual listo sin internet';
      return true;
    } catch (err) {
      console.warn('MediaPipe initialization warning:', err);
      this.isInitializing = false;
      this.isReady = false;
      this.modelLoadStatus = 'error';
      this.modelLoadStatusText = 'Cerebro visual en modo heurístico';
      return false;
    }
  }

  private async initModels(wasmFileset: any, delegate: 'GPU' | 'CPU'): Promise<void> {
    // PoseLandmarker (Lite model for real-time edge mobile performance)
    this.poseLandmarker = await PoseLandmarker.createFromOptions(wasmFileset, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
        delegate,
      },
      runningMode: 'VIDEO',
      numPoses: 2, // Detect up to 2 candidates to lock onto primary shooter
      minPoseDetectionConfidence: 0.72,
      minPosePresenceConfidence: 0.72,
      minTrackingConfidence: 0.70,
    });

    // ObjectDetector for basketball tracking
    try {
      this.objectDetector = await ObjectDetector.createFromOptions(wasmFileset, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite',
          delegate,
        },
        scoreThreshold: 0.45,
        runningMode: 'VIDEO',
        categoryAllowlist: ['sports ball', 'person'],
      });
    } catch (e) {
      console.warn('ObjectDetector optional load notice:', e);
    }
  }

  public setBatterySaverMode(enabled: boolean): void {
    this.isBatterySaver = enabled;
    if (enabled) {
      this.targetFps = 12; // Thermal governor
    } else {
      this.targetFps = 20;
    }
  }

  public setTargetFps(fps: number): void {
    this.targetFps = Math.max(12, Math.min(24, fps));
  }

  public getDelegate(): 'GPU' | 'CPU' {
    return this.activeDelegate;
  }

  public getIsReady(): boolean {
    return this.isReady;
  }

  public getModelStatus(): { status: 'idle' | 'downloading' | 'ready' | 'error'; text: string } {
    return {
      status: this.modelLoadStatus,
      text: this.modelLoadStatusText,
    };
  }

  /**
   * Run throttled inference using decoupled 320x240 offscreen AI canvas.
   * Smooths output landmarks using Exponential Moving Average (EMA alpha = 0.45).
   * Filters out bystanders to lock onto the primary centered shooter.
   */
  public processVideoFrame(video: HTMLVideoElement, nowMs: number): VisionInferenceResult {
    const minIntervalMs = 1000 / this.targetFps;
    const elapsedSinceLast = nowMs - this.lastInferenceTime;

    // Decoupling: Return cached result if throttled
    if (elapsedSinceLast < minIntervalMs) {
      return this.lastResult;
    }

    // Measure FPS window
    this.frameCount++;
    if (nowMs - this.fpsWindowStart >= 1000) {
      this.currentMeasuredFps = this.frameCount;
      this.frameCount = 0;
      this.fpsWindowStart = nowMs;
    }

    const tStart = performance.now();
    this.lastInferenceTime = nowMs;

    // Check if video is ready
    if (!video || video.readyState < 2 || video.videoWidth === 0) {
      return this.lastResult;
    }

    // Copy frame onto offscreen 320x240 buffer to save memory and inference GPU bandwidth
    if (this.offscreenCanvas && this.offscreenCtx) {
      try {
        this.offscreenCtx.drawImage(video, 0, 0, 320, 240);
      } catch (e) {}
    }

    let detectedLandmarks: Landmark33[] | null = null;
    let detectedBall: ObjectDetectionBox | null = null;

    if (this.isReady && this.poseLandmarker) {
      try {
        // Detect poses using the video or offscreen canvas
        const inputSource = this.offscreenCanvas || video;
        const poseResult = this.poseLandmarker.detectForVideo(inputSource as any, nowMs);
        if (poseResult && poseResult.landmarks && poseResult.landmarks.length > 0) {
          // Primary Shooter Lock: Select the largest and most centered person in frame
          if (poseResult.landmarks.length === 1) {
            detectedLandmarks = poseResult.landmarks[0] as Landmark33[];
          } else {
            // Find most centered & largest bounding box
            let bestScore = -1;
            let bestIndex = 0;
            poseResult.landmarks.forEach((pose, idx) => {
              const nose = pose[0];
              const hipL = pose[23];
              const hipR = pose[24];
              const ankleL = pose[27];
              const ankleR = pose[28];
              if (nose && hipL && hipR && ankleL && ankleR) {
                const height = Math.abs(ankleL.y - nose.y);
                const centerX = (hipL.x + hipR.x) / 2;
                const distFromCenter = Math.abs(centerX - 0.5);
                const score = height * 2.0 - distFromCenter * 1.5;
                if (score > bestScore) {
                  bestScore = score;
                  bestIndex = idx;
                }
              }
            });
            detectedLandmarks = poseResult.landmarks[bestIndex] as Landmark33[];
          }
        }
      } catch (e) {
        // Handle rare WebGL context loss or frame sync
      }

      if (this.objectDetector) {
        try {
          const inputSource = this.offscreenCanvas || video;
          const objResult = this.objectDetector.detectForVideo(inputSource as any, nowMs);
          if (objResult && objResult.detections && objResult.detections.length > 0) {
            const best = objResult.detections[0];
            if (best.boundingBox) {
              const vw = this.offscreenCanvas ? 320 : video.videoWidth || 1;
              const vh = this.offscreenCanvas ? 240 : video.videoHeight || 1;
              detectedBall = {
                x: best.boundingBox.originX / vw,
                y: best.boundingBox.originY / vh,
                width: best.boundingBox.width / vw,
                height: best.boundingBox.height / vh,
                score: best.categories[0]?.score || 0.5,
                category: best.categories[0]?.categoryName || 'ball',
              };
            }
          }
        } catch (e) {}
      }
    }

    // Adaptive performance governor (12-24 FPS) based on measured inference ms
    const inferenceDuration = performance.now() - tStart;
    if (inferenceDuration > 55) {
      this.consecutiveLongFrames++;
      if (this.consecutiveLongFrames >= 3 && this.targetFps > 12) {
        this.targetFps = Math.max(12, this.targetFps - 2);
        this.consecutiveLongFrames = 0;
      }
    } else if (inferenceDuration < 28 && !this.isBatterySaver && this.targetFps < 24) {
      this.targetFps = Math.min(24, this.targetFps + 1);
      this.consecutiveLongFrames = 0;
    }

    // ZERO-PLAYER IDLE STATE OR INVALID ANATOMY
    if (!detectedLandmarks || detectedLandmarks.length < 25 || !isValidHumanPose(detectedLandmarks)) {
      this.smoothedLandmarks = null;
      this.lastResult = {
        hasPlayer: false,
        landmarks: null,
        ballBox: detectedBall,
        biomechanics: {
          kneeAngleDeg: 0,
          elbowAngleDeg: 0,
          releaseHeightRatio: 0,
          balanceScore: 0,
          status: 'Buscando atleta en duela...',
          score: 0,
        },
        currentFps: this.currentMeasuredFps,
        isThrottled: this.targetFps < 20,
        isBatterySaver: this.isBatterySaver,
        modelLoadStatus: this.modelLoadStatus,
        modelLoadStatusText: this.modelLoadStatusText,
      };
      return this.lastResult;
    }

    // EMA Landmark Coordinate Smoothing (EMA alpha = 0.45)
    if (!this.smoothedLandmarks || this.smoothedLandmarks.length !== detectedLandmarks.length) {
      this.smoothedLandmarks = detectedLandmarks.map(p => ({ ...p }));
    } else {
      const a = this.emaAlpha;
      for (let i = 0; i < detectedLandmarks.length; i++) {
        const raw = detectedLandmarks[i];
        const prev = this.smoothedLandmarks[i];
        this.smoothedLandmarks[i] = {
          x: a * raw.x + (1 - a) * prev.x,
          y: a * raw.y + (1 - a) * prev.y,
          z: raw.z !== undefined && prev.z !== undefined ? a * raw.z + (1 - a) * prev.z : raw.z,
          visibility: raw.visibility,
        };
      }
    }

    // Kinematic angle calculations on smoothed landmarks
    const biomechanics = computeBiomechanicsFromLandmarks(this.smoothedLandmarks);

    this.lastResult = {
      hasPlayer: true,
      landmarks: this.smoothedLandmarks,
      ballBox: detectedBall,
      biomechanics,
      currentFps: this.currentMeasuredFps,
      isThrottled: this.targetFps < 20,
      isBatterySaver: this.isBatterySaver,
      modelLoadStatus: this.modelLoadStatus,
      modelLoadStatusText: this.modelLoadStatusText,
    };

    return this.lastResult;
  }

  public getLastResult(): VisionInferenceResult {
    return this.lastResult;
  }

  public dispose(): void {
    try {
      this.poseLandmarker?.close();
      this.objectDetector?.close();
    } catch (e) {}
    this.poseLandmarker = null;
    this.objectDetector = null;
    this.isReady = false;
    this.offscreenCanvas = null;
    this.offscreenCtx = null;
    this.smoothedLandmarks = null;
  }
}

/**
 * Kinematic 33-point angle calculation (Swish/Kima standard)
 */
export function computeBiomechanicsFromLandmarks(landmarks: Landmark33[]): BiomechanicsAngles {
  if (!landmarks || landmarks.length < 33) {
    return {
      kneeAngleDeg: 0,
      elbowAngleDeg: 0,
      releaseHeightRatio: 0,
      balanceScore: 0,
      status: 'Buscando atleta en duela...',
      score: 0,
    };
  }

  // 1. Knee Flexion Angle
  const leftKneeAngle = calculateJointAngle(landmarks[23], landmarks[25], landmarks[27]);
  const rightKneeAngle = calculateJointAngle(landmarks[24], landmarks[26], landmarks[28]);
  const kneeAngleDeg = Math.round((leftKneeAngle + rightKneeAngle) / 2) || 118;

  // 2. Elbow Angle (Shooting arm selection)
  const isRightArmHigher = landmarks[16].y < landmarks[15].y;
  const elbowAngleDeg = isRightArmHigher
    ? Math.round(calculateJointAngle(landmarks[12], landmarks[14], landmarks[16]))
    : Math.round(calculateJointAngle(landmarks[11], landmarks[13], landmarks[15]));

  // 3. Release Height Ratio: Wrist height relative to head and hip
  const shootingWrist = isRightArmHigher ? landmarks[16] : landmarks[15];
  const nose = landmarks[0];
  const midHipY = (landmarks[23].y + landmarks[24].y) / 2;
  const totalTorsoHeight = Math.abs(midHipY - nose.y) || 0.3;
  const releaseHeightRatio = Math.min(100, Math.max(0, Math.round(((midHipY - shootingWrist.y) / totalTorsoHeight) * 75)));

  // 4. Lateral Balance
  const midShoulderX = (landmarks[11].x + landmarks[12].x) / 2;
  const midAnkleX = (landmarks[27].x + landmarks[28].x) / 2;
  const lateralDeviation = Math.abs(midShoulderX - midAnkleX);
  const balanceScore = Math.max(0, Math.min(100, Math.round(100 - lateralDeviation * 300)));

  // 5. Composite Swish AI Biomechanics Score (0-100)
  let scoreDeduction = 0;
  if (kneeAngleDeg < 105 || kneeAngleDeg > 135) scoreDeduction += 8;
  if (elbowAngleDeg < 80 || elbowAngleDeg > 102) scoreDeduction += 10;
  if (balanceScore < 75) scoreDeduction += 8;

  const score = Math.max(70, Math.min(99, 94 - scoreDeduction));

  let status = 'Forma Óptima';
  if (elbowAngleDeg > 98) {
    status = 'Codo Abierto';
  } else if (kneeAngleDeg > 130) {
    status = 'Flexión Baja';
  } else if (balanceScore < 75) {
    status = 'Desbalance';
  }

  return {
    kneeAngleDeg,
    elbowAngleDeg,
    releaseHeightRatio,
    balanceScore,
    status,
    score,
  };
}

/**
 * Angle between 3 points in 2D space: A -> B -> C (angle at vertex B)
 */
export function calculateJointAngle(a: Landmark33, b: Landmark33, c: Landmark33): number {
  if (!a || !b || !c) return 180;

  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };

  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  if (mag1 === 0 || mag2 === 0) return 180;

  const cosTheta = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

/**
 * Gate 2 — Strict Anatomical Human Pose Filter (Zero Furniture/Bookshelf Skeletons)
 */
export function isValidHumanPose(
  landmarks: Landmark33[] | null,
  frameWidth: number = 640,
  frameHeight: number = 480
): boolean {
  if (!landmarks || landmarks.length < 29) return false;

  // 1. Require at least 6 core joints with visibility >= 0.65
  // Shoulders (11, 12), Hips (23, 24), and at least 2 of elbows/knees (13, 14, 25, 26)
  const shoulderL = landmarks[11];
  const shoulderR = landmarks[12];
  const hipL = landmarks[23];
  const hipR = landmarks[24];

  if (!shoulderL || !shoulderR || !hipL || !hipR) return false;
  if ((shoulderL.visibility ?? 0) < 0.65 || (shoulderR.visibility ?? 0) < 0.65) return false;
  if ((hipL.visibility ?? 0) < 0.65 || (hipR.visibility ?? 0) < 0.65) return false;

  const extremityIndices = [13, 14, 25, 26]; // elbows and knees
  let validExtremities = 0;
  for (const idx of extremityIndices) {
    if ((landmarks[idx]?.visibility ?? 0) >= 0.65) {
      validExtremities++;
    }
  }
  if (validExtremities < 2) return false;

  // 2. Upright human proportions check
  // Compute bounding box
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const lm of landmarks) {
    if ((lm.visibility ?? 0) > 0.4) {
      if (lm.x < minX) minX = lm.x;
      if (lm.x > maxX) maxX = lm.x;
      if (lm.y < minY) minY = lm.y;
      if (lm.y > maxY) maxY = lm.y;
    }
  }

  const boxWidth = maxX - minX;
  const boxHeight = maxY - minY;

  // Total height >= 0.18 * frameHeight
  if (boxHeight < 0.18) return false;

  // Torso height >= 0.12 * frameHeight
  const midShoulderY = (shoulderL.y + shoulderR.y) / 2;
  const midHipY = (hipL.y + hipR.y) / 2;
  const torsoHeight = Math.abs(midHipY - midShoulderY);
  if (torsoHeight < 0.12) return false;

  // Upright aspect ratio: boxHeight > boxWidth * 1.1
  if (boxHeight <= boxWidth * 1.05) return false;

  return true;
}

export const browserVisionService = new BrowserVisionService();
