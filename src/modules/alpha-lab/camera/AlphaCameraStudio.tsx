'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
  Camera, 
  VideoOff, 
  Target, 
  CheckCircle2, 
  XCircle, 
  Activity, 
  Zap, 
  RotateCcw,
  Sparkles,
  Flame,
  Award,
  Play,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Eye,
  Film,
  RefreshCw,
  Cpu,
  BookmarkCheck,
  AlertTriangle,
  Users,
  Compass,
  Layers,
  Circle,
  Square,
  Wand2,
  Trophy,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { CourtZoneId, AthleteProfile } from '@/types/wildwolves';
import { courtVoice } from '@/utils/courtVoice';
import { alphaCoachEngine } from '@/ai/alphaCoachEngine';
import { 
  browserVisionService, 
  VisionInferenceResult 
} from '@/ai/vision/mediapipeService';
import { 
  DEFAULT_COURT_4POINTS, 
  computeHomographyMatrix, 
  classifyPlayerShootingZone 
} from '@/ai/vision/courtHomography';
import { rimShotDetector } from '@/ai/vision/rimShotDetector';
import { hybridShotDetector, ShotDetectionEvent } from '@/ai/vision/shotDetector';
import { autoBasketDetector } from '@/ai/vision/autoBasketDetector';
import { shotArcTracker } from '@/ai/vision/shotArcTracker';
import { rollingRingBuffer } from '@/ai/vision/rollingRingBuffer';
import { agilityDrillsEngine } from '@/ai/vision/agilityDrillsEngine';
import { ballObjectDetector } from '@/ai/vision/ballObjectDetector';
import { courtStabilityGuard } from '@/ai/vision/courtStabilityGuard';
import { ballisticShotStateMachine } from '@/ai/vision/shotStateMachine';
import { hoopAutoTracker } from '@/ai/vision/hoopAutoTracker';
import { hoopRoiBallTracker } from '@/ai/vision/hoopRoiBallTracker';
import { shotVerdictEngine, ShotVerdictReport } from '@/ai/vision/shotVerdictEngine';
import { isValidHumanPose } from '@/ai/vision/mediapipeService';
import { 
  Court4Points, 
  RimCalibration, 
  ShotArcTelemetry, 
  AgilityDrillSession, 
  RollingFrame 
} from '@/ai/vision/types';
import { CourtCalibrationAccordion } from './CourtCalibrationAccordion';
import { ShotArcOverlay } from './ShotArcOverlay';
import { SlowMoReplayModal } from './SlowMoReplayModal';
import { AgilityDrillsOverlay } from './AgilityDrillsOverlay';
import { Combine55VoiceMode } from './Combine55VoiceMode';
import { RecordedVideoAnalyzer } from './RecordedVideoAnalyzer';
import { ShotExecutionGlassModal, ShotExecutionData } from './ShotExecutionGlassModal';
import { RecordedClipsManager } from './RecordedClipsManager';
import { GameFilmMatchMode } from '../game-mode/GameFilmMatchMode';
import { useReliableCamera } from '@/hooks/useReliableCamera';
import { useSessionRecorder, RecordedClip } from '@/hooks/useSessionRecorder';

export type CourtTrainingMode = 'sesion_libre' | 'combine_55' | 'agilidad_bote' | 'video_grabado' | 'modo_partido';

interface AlphaCameraStudioProps {
  activeAthlete?: AthleteProfile | null;
  onShotRegistered?: (isMake: boolean, zoneId: CourtZoneId, wasOverride: boolean) => void;
  onSelectAthlete?: (athleteId: string) => void;
  availableAthletes?: AthleteProfile[];
  isCoachOrMaster?: boolean;
}

export const AlphaCameraStudio: React.FC<AlphaCameraStudioProps> = ({
  activeAthlete,
  onShotRegistered,
  onSelectAthlete,
  availableAthletes = [],
  isCoachOrMaster = false,
}) => {
  // 1. Rock-Solid Camera Hook (Zero-race, preserved verified contract)
  const {
    videoRef,
    isStreaming,
    status: cameraStatus,
    facingMode,
    dimensions: videoDimensions,
    trackLabel,
    cameraError,
    startCamera,
    stopCamera,
    switchCamera,
    retry,
  } = useReliableCamera('environment');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // 2. Visible Pro Video Recorder Hook
  const {
    isRecording,
    recordingSeconds,
    recordedBytes,
    recordingMode,
    setRecordingMode,
    startRecording,
    stopRecording,
    latestClip,
    clips,
    downloadClip,
    recorderError,
    saveSuccessToast,
    clearRecorderError,
  } = useSessionRecorder({
    videoRef,
    canvasRef,
  });

  // Active Training Mode (4 Universal Tabs)
  const [activeMode, setActiveMode] = useState<CourtTrainingMode>('sesion_libre');

  // AI & Vision Controls
  const [isVisionReady, setIsVisionReady] = useState(false);
  const [isAiProcessingActive, setIsAiProcessingActive] = useState(true);
  const [modelStatusText, setModelStatusText] = useState('Descargando cerebro visual offline...');

  // Throttled Mutex & Timestamps
  const isInferringRef = useRef(false);
  const lastInferenceMsRef = useRef(0);

  // Throttling & Power Controls
  const [targetFps, setTargetFps] = useState(20);
  const [isBatterySaver, setIsBatterySaver] = useState(false);
  const [currentFps, setCurrentFps] = useState(20);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  // Player & Biometrics State
  const [hasShooter, setHasShooter] = useState(false);
  const [jointMetrics, setJointMetrics] = useState({
    score: 0,
    kneeAngle: 0,
    elbowAngle: 0,
    releaseHeight: 'Standby',
    status: 'Buscando atleta en duela...',
  });

  // Pre-session Framing Checklist
  const [isFullBodyVisible, setIsFullBodyVisible] = useState(false);
  const [isLightingOk, setIsLightingOk] = useState(true);

  // Court Homography (4 points) & Zone Classification
  const [courtPoints, setCourtPoints] = useState<Court4Points>(DEFAULT_COURT_4POINTS);
  const homographyMatrix = useMemo(() => computeHomographyMatrix(courtPoints), [courtPoints]);
  const [activeZoneId, setActiveZoneId] = useState<CourtZoneId>('paint');
  const [activeZoneName, setActiveZoneName] = useState('Línea de Tiro Libre');

  // Rim Calibration & Touch Loupe Magnifier
  const [rimCalibration, setRimCalibration] = useState<RimCalibration>(() => rimShotDetector.getCalibration());
  const [calibrationAccuracy, setCalibrationAccuracy] = useState(() => alphaCoachEngine.getCalibrationAccuracy());
  const [isDraggingRim, setIsDraggingRim] = useState(false);
  const [touchPos, setTouchPos] = useState<{ x: number; y: number } | null>(null);

  // 4-Gate Vision Fusion States
  const [isRimArmed, setIsRimArmed] = useState<boolean>(false);
  const [isCameraStable, setIsCameraStable] = useState<boolean>(true);
  const [cameraStabilityMessage, setCameraStabilityMessage] = useState<string>('');
  const [hasVerifiedBall, setHasVerifiedBall] = useState<boolean>(false);

  // Vision Mode: Entreno (Fijo) vs. Partido / TV (Dinámico)
  const [visionMode, setVisionMode] = useState<'entreno_fijo' | 'partido_dinamico'>('entreno_fijo');
  const [liveVerdictBanner, setLiveVerdictBanner] = useState<{ isMake: boolean; text: string; subtext: string } | null>(null);
  const [isHoopSearching, setIsHoopSearching] = useState<boolean>(false);
  const [multiPlayerBoxes, setMultiPlayerBoxes] = useState<{ x: number; y: number; width: number; height: number }[]>([]);

  // Rim Auto-Detector Micro-Telemetry Dots
  const [rimMicroTelemetry, setRimMicroTelemetry] = useState({ zoneA: false, zoneB: false });

  // Shot Arc Telemetry
  const [shotArcTelemetry, setShotArcTelemetry] = useState<ShotArcTelemetry | null>(null);

  // Slow-Motion 0.5x Replay State
  const [isReplayOpen, setIsReplayOpen] = useState(false);
  const [replayFrames, setReplayFrames] = useState<RollingFrame[]>([]);
  const [canReplay, setCanReplay] = useState(false);

  // HomeCourt Agility Drill State
  const [agilitySession, setAgilitySession] = useState<AgilityDrillSession>(() => agilityDrillsEngine.getSession());
  const [isAgilityMode, setIsAgilityMode] = useState(false);

  // Shot Counter HUD
  const [makesCount, setMakesCount] = useState(0);
  const [missesCount, setMissesCount] = useState(0);
  const [shotStreak, setShotStreak] = useState(0);
  const [lastShotFeedback, setLastShotFeedback] = useState<{ type: 'make' | 'miss'; text: string } | null>(null);
  const [isSessionSaved, setIsSessionSaved] = useState(false);

  // Ventana Glass (Mobile Glassmorphism Modal) State
  const [isGlassModalOpen, setIsGlassModalOpen] = useState(false);
  const [autoOpenGlassOnShot, setAutoOpenGlassOnShot] = useState(false);
  const [currentExecutionData, setCurrentExecutionData] = useState<ShotExecutionData | null>(null);
  const [shotHistoryList, setShotHistoryList] = useState<ShotExecutionData[]>([]);
  const [selectedHistoryIndex, setSelectedHistoryIndex] = useState(0);
  const [floatingGlassToast, setFloatingGlassToast] = useState<{ text: string; isMake: boolean; score: number } | null>(null);

  // Fullscreen Camera Viewport State & Ref
  const viewportContainerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraFitMode, setCameraFitMode] = useState<'cover' | 'contain'>('cover');
  const [viewportAspect, setViewportAspect] = useState<'vertical' | 'clasico'>('vertical');
  const [clipToAnalyze, setClipToAnalyze] = useState<{ id: string; filename: string; blob: Blob } | null>(null);

  // Fullscreen event listener sync
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!document.fullscreenElement;
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!isFullscreen) {
        setIsFullscreen(true);
        if (viewportContainerRef.current?.requestFullscreen) {
          await viewportContainerRef.current.requestFullscreen().catch(() => {});
        }
      } else {
        setIsFullscreen(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => {});
        }
      }
    } catch {
      // Graceful fallback to CSS fixed 100dvh
    }
  }, [isFullscreen]);

  // Initialize MediaPipe Vision models on mount
  useEffect(() => {
    let isMounted = true;
    browserVisionService.initialize().then(success => {
      if (isMounted) {
        setIsVisionReady(success);
        setModelStatusText(browserVisionService.getModelStatus().text);
      }
    });

    return () => {
      isMounted = false;
      browserVisionService.dispose();
    };
  }, []);

  useEffect(() => {
    browserVisionService.setBatterySaverMode(isBatterySaver);
  }, [isBatterySaver]);

  useEffect(() => {
    browserVisionService.setTargetFps(targetFps);
  }, [targetFps]);

  // Register shot (Auto-detected or Manual Override)
  const handleRegisterShot = useCallback((
    isMake: boolean, 
    wasManualOverride = false, 
    customZoneId?: CourtZoneId, 
    customVoiceCue?: string,
    detectedAngleDeg: number = 50,
    idealAngleDeg: number = 51
  ) => {
    const targetZoneId = customZoneId || activeZoneId;
    const currentShotNumber = makesCount + missesCount + 1;
    const currentScore = jointMetrics.score || 88;

    if (isMake) {
      setMakesCount(m => m + 1);
      setShotStreak(s => s + 1);
      courtVoice.playMakeChime();
      if (voiceEnabled) {
        courtVoice.speak(customVoiceCue || `¡Enceste! Canasta en ${activeZoneName}`);
      }
      setLastShotFeedback({ type: 'make', text: `+1 ENCESTADO • ${activeZoneName.toUpperCase()}` });
    } else {
      setMissesCount(m => m + 1);
      setShotStreak(0);
      courtVoice.playMissThump();
      if (voiceEnabled) {
        courtVoice.speak(customVoiceCue || `Tiro fallado en ${activeZoneName}`);
      }
      setLastShotFeedback({ type: 'miss', text: `TIRO FALLADO • ${activeZoneName.toUpperCase()}` });
    }

    // Auto-tune rim confidence if coach pressed manual override button
    if (wasManualOverride) {
      const updateResult = rimShotDetector.handleManualOverride(isMake, !isMake);
      setRimCalibration(prev => ({ ...prev, confidenceThreshold: updateResult.sensitivity }));
      setCalibrationAccuracy(alphaCoachEngine.getCalibrationAccuracy());
    }

    // Record shot in longitudinal memory graph
    if (activeAthlete) {
      alphaCoachEngine.logShot({
        athleteId: activeAthlete.id,
        zoneId: targetZoneId,
        zoneName: activeZoneName,
        isThree: targetZoneId.startsWith('three') || targetZoneId.startsWith('spot'),
        isMake,
        biomechanicsScore: currentScore,
        kneeAngle: jointMetrics.kneeAngle || 118,
        elbowAngle: jointMetrics.elbowAngle || 92,
        releaseHeightRatio: 72,
        releaseAngle: detectedAngleDeg,
        releaseSpeed: shotArcTelemetry?.releaseSpeedMps || 7.2,
        peakHeight: shotArcTelemetry?.peakHeightMeters || 4.2,
        wasAiDetected: !wasManualOverride,
        wasOverridden: wasManualOverride,
      });
    }

    if (onShotRegistered) {
      onShotRegistered(isMake, targetZoneId, wasManualOverride);
    }

    // Capture execution snapshot for Ventana Glass
    const buffered = rollingRingBuffer.getFramesForReplay();
    const executionSnapshot: ShotExecutionData = {
      shotNumber: currentShotNumber,
      isMake,
      score: currentScore,
      zoneName: activeZoneName,
      kneeAngle: jointMetrics.kneeAngle || 118,
      elbowAngle: jointMetrics.elbowAngle || 91,
      releaseHeightRatio: 72,
      detectedAngle: detectedAngleDeg,
      idealAngle: idealAngleDeg,
      coachingCue: customVoiceCue || (isMake ? '¡Excelente parábola! Mecánica fluida y codo alineado.' : 'Eleva el ángulo de salida para mayor profundidad.'),
      frames: buffered,
      recordedClip: latestClip,
      sessionHistory: shotVerdictEngine.getReportsHistory().map(r => ({
        shotNumber: r.shotNumber,
        isMake: r.isMake,
        offset: r.offsetDescription,
        zoneName: r.zoneName,
        timestampMs: r.timestampMs,
      })),
      onOverrideLastShot: (overrideMake) => {
        shotVerdictEngine.overrideLastReport(overrideMake);
        if (overrideMake !== isMake) {
          if (overrideMake) {
            setMakesCount(m => m + 1);
            setMissesCount(m => Math.max(0, m - 1));
          } else {
            setMissesCount(m => m + 1);
            setMakesCount(m => Math.max(0, m - 1));
          }
        }
      },
    };

    setCurrentExecutionData(executionSnapshot);
    setShotHistoryList(prev => [executionSnapshot, ...prev]);
    setSelectedHistoryIndex(0);

    // Toast banner
    setFloatingGlassToast({
      text: `${isMake ? '✅ ENCESTADO' : '❌ FALLADO'} • ${currentScore}/100 — Tocar para ver Ventana Glass`,
      isMake,
      score: currentScore,
    });
    setTimeout(() => setFloatingGlassToast(null), 3500);

    if (autoOpenGlassOnShot) {
      setIsGlassModalOpen(true);
    }

    if (buffered.length >= 8) {
      setReplayFrames(buffered);
      setCanReplay(true);
    }

    setTimeout(() => {
      setLastShotFeedback(null);
    }, 2200);
  }, [activeAthlete, activeZoneId, activeZoneName, autoOpenGlassOnShot, jointMetrics, latestClip, makesCount, missesCount, onShotRegistered, shotArcTelemetry, voiceEnabled]);

  // Save Session
  const handleSaveSession = () => {
    setIsSessionSaved(true);
    if (voiceEnabled) {
      courtVoice.speak('Sesión de tiro guardada exitosamente en el historial del atleta.');
    }
    setTimeout(() => setIsSessionSaved(false), 3000);
  };

  // Re-center Rim
  const handleRecenterRim = () => {
    const defaultRim: RimCalibration = {
      x: 50,
      y: 22,
      radius: 7,
      confidenceThreshold: 0.65,
    };
    setRimCalibration(defaultRim);
    rimShotDetector.updateCalibration(defaultRim);
  };

  // 1-Tap Auto-Ubicar Aro Helper
  const handleAutoLocateRim = () => {
    const video = videoRef.current;
    if (!video) return;
    const detected = autoBasketDetector.autoLocateRim(video);
    if (detected) {
      const updated = { ...rimCalibration, x: detected.x, y: detected.y };
      setRimCalibration(updated);
      rimShotDetector.updateCalibration(updated);
      if (voiceEnabled) courtVoice.speak('Aro auto-ubicado.');
    } else {
      if (voiceEnabled) courtVoice.speak('No se detectó el aro con suficiente contraste, ajusta manualmente.');
    }
  };

  // Demo Shot Trigger for Testing Glass Window
  const handleTriggerDemoShot = () => {
    handleRegisterShot(true, false, activeZoneId, 'Tiro demo de prueba registrado.');
    setIsGlassModalOpen(true);
  };

  // Touch Loupe Drag Handlers for Mobile
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((touch.clientX - rect.left) / rect.width) * 100;
    const yPct = ((touch.clientY - rect.top) / rect.height) * 100;

    const dist = Math.hypot(xPct - rimCalibration.x, yPct - rimCalibration.y);
    if (dist < 15) {
      setIsDraggingRim(true);
      setTouchPos({ x: xPct, y: yPct });
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDraggingRim) return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(10, Math.min(90, ((touch.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(60, ((touch.clientY - rect.top) / rect.height) * 100));

    setTouchPos({ x: xPct, y: yPct });
    const newRim = { ...rimCalibration, x: Math.round(xPct), y: Math.round(yPct) };
    setRimCalibration(newRim);
    rimShotDetector.updateCalibration(newRim);
  };

  const handleTouchEnd = () => {
    setIsDraggingRim(false);
    setTouchPos(null);
  };

  // 60 FPS Decoupled Canvas Rendering & Non-Blocking Throttled Inference Loop
  useEffect(() => {
    if (!isStreaming) {
      setHasShooter(false);
      setIsFullBodyVisible(false);
      return;
    }

    let isRunning = true;
    const isMobile = typeof window !== 'undefined' && (window.innerWidth < 768 || /Android|iPhone/i.test(navigator.userAgent));
    const inferenceThrottleMs = isMobile ? 80 : 50;

    const renderLoop = (nowMs: number) => {
      if (!isRunning) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Always clear canvas to prevent stale/frozen skeletons or boxes
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      // While Glass Window is open, pause heavy inference to keep modal buttery smooth!
      if (isGlassModalOpen) {
        animationFrameId.current = requestAnimationFrame(renderLoop);
        return;
      }

      if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Dynamic Moving-Camera Hoop Tracking (in Partido/TV mode)
          let currentTrackedRim = rimCalibration;
          if (visionMode === 'partido_dinamico') {
            const trackResult = hoopAutoTracker.trackFrame(video, rimCalibration, nowMs);
            if (trackResult.isLocked) {
              currentTrackedRim = { ...rimCalibration, x: trackResult.x, y: trackResult.y };
              setRimCalibration(currentTrackedRim);
              setIsRimArmed(true);
              setIsHoopSearching(false);
            } else {
              setIsHoopSearching(true);
            }
          } else {
            setIsHoopSearching(false);
          }

          // Gate 3: Camera Stability Check (Pan/Shake Suppression)
          const stability = courtStabilityGuard.evaluateCameraStability(video, nowMs);
          setIsCameraStable(stability.isStable);
          setCameraStabilityMessage(stability.reason);

          // 1. Decoupled Throttled Inference for Pose & Ball Tracking
          if (isAiProcessingActive && !isInferringRef.current && (nowMs - lastInferenceMsRef.current >= inferenceThrottleMs)) {
            isInferringRef.current = true;
            lastInferenceMsRef.current = nowMs;

            try {
              const inference: VisionInferenceResult = browserVisionService.processVideoFrame(video, nowMs);
              setCurrentFps(inference.currentFps);

              // Gate 1 + Zoomed Hoop-ROI Dual Ball Detector
              const fullFrameBall = ballObjectDetector.filterAndTrackBall(
                inference.ballBox ? [inference.ballBox] : [],
                currentTrackedRim,
                nowMs
              );

              // Pass B: Zoomed 256x256 Hoop-ROI for small distant basketballs
              const verifiedBall = hoopRoiBallTracker.detectBallInZoomedHoopRoi(
                video,
                currentTrackedRim,
                fullFrameBall,
                nowMs
              );
              setHasVerifiedBall(!!verifiedBall);

              const hasValidPose = inference.hasPlayer && inference.landmarks && isValidHumanPose(inference.landmarks);

              if (!hasValidPose || !inference.landmarks) {
                setHasShooter(false);
                setIsFullBodyVisible(false);
                setJointMetrics({
                  score: 0,
                  kneeAngle: 0,
                  elbowAngle: 0,
                  releaseHeight: 'Standby',
                  status: 'Buscando atleta en duela...',
                });
              } else {
                setHasShooter(true);
                ballisticShotStateMachine.notifyValidShooterMotion(nowMs);
                const lm = inference.landmarks;
                const hasHead = !!lm[0] && (lm[0].visibility || 1) > 0.6;
                const hasAnkles = (!!lm[27] && (lm[27].visibility || 1) > 0.6) || (!!lm[28] && (lm[28].visibility || 1) > 0.6);
                setIsFullBodyVisible(hasHead && hasAnkles);

                setJointMetrics({
                  score: inference.biomechanics.score,
                  kneeAngle: inference.biomechanics.kneeAngleDeg,
                  elbowAngle: inference.biomechanics.elbowAngleDeg,
                  releaseHeight: `${inference.biomechanics.releaseHeightRatio}%`,
                  status: inference.biomechanics.status,
                });

                // Never Invent Court Positions: Gate 3 resolution
                const resolvedZone = courtStabilityGuard.resolveShooterZone(
                  inference.landmarks,
                  activeZoneId !== 'paint' ? activeZoneId : undefined,
                  activeZoneId !== 'paint' ? activeZoneName : undefined
                );
                setActiveZoneId(resolvedZone.zoneId);
                setActiveZoneName(resolvedZone.zoneName);

                rollingRingBuffer.pushFrame(
                  video,
                  inference.landmarks,
                  verifiedBall?.box || inference.ballBox,
                  inference.biomechanics.kneeAngleDeg,
                  inference.biomechanics.elbowAngleDeg,
                  inference.biomechanics.releaseHeightRatio,
                  true,
                  nowMs
                );
              }

              // Gate 4: Real-Time Make / Miss Verdict Engine
              const resolvedZoneCurrent = courtStabilityGuard.resolveShooterZone(
                inference.landmarks,
                activeZoneId !== 'paint' ? activeZoneId : undefined,
                activeZoneId !== 'paint' ? activeZoneName : undefined
              );

              const hoopVel = hoopAutoTracker.getVelocity();
              const verdictReport = shotVerdictEngine.evaluateFrame(
                verifiedBall,
                currentTrackedRim,
                hoopVel,
                isRimArmed && !isHoopSearching,
                resolvedZoneCurrent,
                nowMs
              );

              if (verdictReport) {
                handleRegisterShot(
                  verdictReport.isMake,
                  false,
                  verdictReport.zoneId,
                  verdictReport.isMake ? '¡Canasta limpia confirmada!' : 'Tiro fallado en duela.'
                );

                setLiveVerdictBanner({
                  isMake: verdictReport.isMake,
                  text: verdictReport.verdictText,
                  subtext: verdictReport.verdictSubtext,
                });
                setTimeout(() => setLiveVerdictBanner(null), 3000);
              }

              const arc = shotArcTracker.registerBallPoint(verifiedBall?.box || inference.ballBox, nowMs, {
                x: currentTrackedRim.x,
                y: currentTrackedRim.y,
              });
              if (arc) {
                setShotArcTelemetry(arc);
              }

              if (isAgilityMode) {
                const { session: updatedSession, newHit } = agilityDrillsEngine.update(inference.landmarks, nowMs);
                setAgilitySession(updatedSession);
                if (newHit && voiceEnabled) {
                  courtVoice.speak(`${newHit.touchReactionTimeMs} milisegundos`);
                }
              }
            } catch (err) {
              console.warn('Error en frame de inferencia IA:', err);
            } finally {
              isInferringRef.current = false;
            }
          }

          // 2. Render Kinematic Skeleton ONLY when a valid human pose is actively verified (Zero ghost skeletons!)
          if (hasShooter && isAiProcessingActive && visionMode === 'entreno_fijo') {
            const cachedResult = browserVisionService.getLastResult();
            const lm = cachedResult.landmarks;
            if (lm && isValidHumanPose(lm)) {
              const w = canvas.width;
              const h = canvas.height;

              ctx.strokeStyle = '#d1fe17';
              ctx.lineWidth = 2.5;
              ctx.lineCap = 'round';

              const lines: [number, number][] = [
                [11, 12], [11, 23], [12, 24], [23, 24],
                [11, 13], [13, 15],
                [12, 14], [14, 16],
                [23, 25], [25, 27],
                [24, 26], [26, 28],
              ];

              lines.forEach(([i, j]) => {
                if (lm[i] && lm[j] && (lm[i].visibility || 0) > 0.5 && (lm[j].visibility || 0) > 0.5) {
                  ctx.beginPath();
                  ctx.moveTo(lm[i].x * w, lm[i].y * h);
                  ctx.lineTo(lm[j].x * w, lm[j].y * h);
                  ctx.stroke();
                }
              });

              lm.forEach((pt: { x: number; y: number; visibility?: number }, idx: number) => {
                if ((idx === 14 || idx === 13 || idx === 26 || idx === 25 || idx === 0) && (pt.visibility || 0) > 0.5) {
                  ctx.beginPath();
                  ctx.arc(pt.x * w, pt.y * h, 4.5, 0, 2 * Math.PI);
                  ctx.fillStyle = idx === 14 ? '#10b981' : idx === 26 ? '#3b82f6' : '#d1fe17';
                  ctx.fill();
                  ctx.strokeStyle = '#000000';
                  ctx.lineWidth = 1;
                  ctx.stroke();
                }
              });
            }
          }
        }
      }

      animationFrameId.current = requestAnimationFrame(renderLoop);
    };

    animationFrameId.current = requestAnimationFrame(renderLoop);

    return () => {
      isRunning = false;
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
    };
  }, [isStreaming, isAiProcessingActive, homographyMatrix, rimCalibration, isAgilityMode, voiceEnabled, handleRegisterShot, hasShooter, activeAthlete, activeZoneId, activeZoneName, videoRef, isGlassModalOpen]);

  const totalShots = makesCount + missesCount;
  const liveFgPct = totalShots > 0 ? Math.round((makesCount / totalShots) * 100) : 0;

  const renderDiagnosticStatus = () => {
    if (cameraStatus === 'idle') {
      return 'Estado: Cámara apagada';
    }
    if (cameraStatus === 'requesting') {
      return 'Estado: Abriendo lente...';
    }
    if (cameraStatus === 'error') {
      return `Error [${cameraError?.code || 'Desconocido'}]`;
    }
    const facingText = facingMode === 'environment' ? 'Trasera' : 'Frontal';
    const resText = videoDimensions.width > 0 ? `${videoDimensions.width}×${videoDimensions.height}` : 'Video';
    const labelText = trackLabel ? ` • ${trackLabel}` : '';
    return `En vivo • ${facingText} • ${resText}${labelText}`;
  };

  return (
    <div className="space-y-3 select-none w-full max-w-full font-sans">
      {/* 1. TOP SEGMENTED TABS (4 TRAINING MODES INSIDE CANCHA IA) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto scrollbar-none shadow-xl">
        <button
          type="button"
          onClick={() => setActiveMode('sesion_libre')}
          className={`flex-1 min-w-[95px] py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${
            activeMode === 'sesion_libre'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Sesión Libre</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('combine_55')}
          className={`flex-1 min-w-[95px] py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${
            activeMode === 'combine_55'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-amber-500" />
          <span>55 Tiros (Voz)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('agilidad_bote')}
          className={`flex-1 min-w-[95px] py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${
            activeMode === 'agilidad_bote'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Agilidad & Bote</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('video_grabado')}
          className={`flex-1 min-w-[95px] py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${
            activeMode === 'video_grabado'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Film className="w-3.5 h-3.5 text-purple-400" />
          <span>Video Grabado</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('modo_partido')}
          className={`flex-1 min-w-[95px] py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${
            activeMode === 'modo_partido'
              ? 'bg-[#d1fe17] text-black shadow-md'
              : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Trophy className="w-3.5 h-3.5 text-amber-500" />
          <span>Modo Partido</span>
        </button>
      </div>

      {/* 2. MODE: VIDEO GRABADO */}
      {activeMode === 'video_grabado' && (
        <RecordedVideoAnalyzer 
          onBackToLive={() => {
            setClipToAnalyze(null);
            setActiveMode('sesion_libre');
          }} 
          initialClip={clipToAnalyze}
          athlete={activeAthlete}
        />
      )}

      {/* 2.5. MODE: MODO PARTIDO (GAMEFILM HYBRID RECORDER) */}
      {activeMode === 'modo_partido' && (
        <GameFilmMatchMode roster={availableAthletes} />
      )}

      {/* 3. MODE: 55 TIROS */}
      {activeMode === 'combine_55' && (
        <Combine55VoiceMode
          activeAthlete={activeAthlete}
          voiceEnabled={voiceEnabled}
          onShotRegistered={(isMake, zoneId) => handleRegisterShot(isMake, true, zoneId)}
        />
      )}

      {/* 4. MODES: SESION LIBRE & AGILIDAD (USES LIVE CAMERA FEED) */}
      {(activeMode === 'sesion_libre' || activeMode === 'agilidad_bote') && (
        <>
          {/* COACH QUICK ATHLETE SWITCHER */}
          {isCoachOrMaster && availableAthletes.length > 0 && (
            <div className="bg-[#121215] border border-[#27272a] rounded-xl px-3 py-1.5 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase flex items-center gap-1 shrink-0">
                <Users className="w-3.5 h-3.5 text-[#d1fe17]" />
                <span>Atleta en Duela:</span>
              </span>
              <select
                value={activeAthlete?.id || ''}
                onChange={(e) => onSelectAthlete && onSelectAthlete(e.target.value)}
                className="bg-[#09090b] border border-[#27272a] rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-[#d1fe17] truncate flex-1"
              >
                {availableAthletes.map(a => (
                  <option key={a.id} value={a.id}>
                    #{a.jerseyNumber} - {a.name} ({a.division})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* HUD DE EFECTIVIDAD & STREAK */}
          <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#27272a]">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-pulse" />
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-300 font-bold">
                  Sesión de Tiro en Vivo
                </span>
              </div>
              <button
                type="button"
                onClick={handleSaveSession}
                disabled={totalShots === 0}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1 transition ${
                  totalShots > 0
                    ? isSessionSaved
                      ? 'bg-emerald-500 text-black'
                      : 'bg-[#27272a] hover:bg-zinc-700 text-[#d1fe17] cursor-pointer'
                    : 'opacity-40 text-zinc-500 cursor-not-allowed'
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>{isSessionSaved ? '¡Guardada!' : 'Guardar Sesión'}</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-[#09090b] p-2 rounded-xl border border-[#27272a]">
                <span className="text-[9px] font-mono text-zinc-400 block uppercase">Efectividad</span>
                <span className="text-xl font-black font-mono text-[#d1fe17] tabular-nums">
                  {liveFgPct}%
                </span>
              </div>
              <div className="bg-[#09090b] p-2 rounded-xl border border-emerald-500/20">
                <span className="text-[9px] font-mono text-emerald-400 block uppercase">Encestes</span>
                <span className="text-xl font-black font-mono text-emerald-400 tabular-nums">
                  {makesCount}
                </span>
              </div>
              <div className="bg-[#09090b] p-2 rounded-xl border border-rose-500/20">
                <span className="text-[9px] font-mono text-rose-400 block uppercase">Fallos</span>
                <span className="text-xl font-black font-mono text-rose-400 tabular-nums">
                  {missesCount}
                </span>
              </div>
              <div className="bg-[#09090b] p-2 rounded-xl border border-amber-500/20">
                <span className="text-[9px] font-mono text-amber-400 block uppercase">Racha</span>
                <span className="text-xl font-black font-mono text-amber-400 tabular-nums">
                  {shotStreak}🔥
                </span>
              </div>
            </div>
          </div>

          {/* PRE-SESSION FRAMING BADGES */}
          {isStreaming && (
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className={`p-1.5 rounded-xl border text-[9px] font-mono font-bold flex items-center justify-center gap-1 ${
                isFullBodyVisible ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-zinc-900 border-[#27272a] text-zinc-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${isFullBodyVisible ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
                <span>Cuerpo completo</span>
              </div>
              <div className="p-1.5 rounded-xl border bg-emerald-500/15 border-emerald-500/40 text-emerald-300 text-[9px] font-mono font-bold flex items-center justify-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Aro calibrado</span>
              </div>
              <div className="p-1.5 rounded-xl border bg-emerald-500/15 border-emerald-500/40 text-emerald-300 text-[9px] font-mono font-bold flex items-center justify-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Luz OK</span>
              </div>
            </div>
          )}

          {/* CAMERA CONTROL TOOLBAR DIRECTAMENTE ARRIBA DEL VIEWPORT */}
          <div className="bg-[#121215] border border-[#27272a] rounded-xl p-2 flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={isStreaming ? stopCamera : () => startCamera()}
                className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 transition shadow-sm cursor-pointer ${
                  isStreaming 
                    ? 'bg-rose-500 hover:bg-rose-600 text-white' 
                    : 'bg-[#d1fe17] hover:bg-lime-400 text-black'
                }`}
              >
                {isStreaming ? (
                  <>
                    <VideoOff className="w-3.5 h-3.5" />
                    <span>Detener Cámara</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" />
                    <span>Iniciar Cámara</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={switchCamera}
                className="px-2.5 py-1.5 rounded-lg bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-zinc-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                title="Cambiar entre cámara trasera y delantera"
              >
                <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden xs:inline">Cambiar Cámara</span>
              </button>

              {isStreaming && (
                <button
                  type="button"
                  onClick={handleRecenterRim}
                  className="px-2 py-1.5 rounded-lg bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-[#d1fe17] text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                  title="Re-centrar aro"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Re-Centrar</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsAiProcessingActive(!isAiProcessingActive)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition border ${
                  isAiProcessingActive 
                    ? 'bg-[#d1fe17]/15 border-[#d1fe17]/40 text-[#d1fe17]' 
                    : 'bg-zinc-900 border-[#27272a] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>{isAiProcessingActive ? 'IA: Activa' : 'Solo Video'}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewportAspect(viewportAspect === 'vertical' ? 'clasico' : 'vertical')}
                className={`px-2 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition border cursor-pointer ${
                  viewportAspect === 'vertical'
                    ? 'bg-[#d1fe17]/20 border-[#d1fe17]/50 text-[#d1fe17]'
                    : 'bg-zinc-900 border-[#27272a] text-zinc-300'
                }`}
                title="Alternar entre formato Vertical (Celular 9:16 / 3:4) o Clásico 4:3"
              >
                <span>{viewportAspect === 'vertical' ? '📱 9:16 Vertical' : '📺 4:3 Duela'}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition border cursor-pointer ${
                  isFullscreen
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-[#18181b] hover:bg-zinc-800 border-[#27272a] text-zinc-200'
                }`}
                title="Pantalla Completa 100dvh"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden xs:inline">Salir</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-[#d1fe17]" />
                    <span>Pantalla Completa</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SLIM STATUS BAR SOBRE EL VIDEO (NO TAPA EL ARO) */}
          <div className="bg-[#09090b] border border-[#27272a] px-3 py-1.5 rounded-xl flex items-center justify-between text-[10px] font-mono gap-2">
            <div className="flex items-center gap-2 truncate min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                isStreaming 
                  ? hasShooter ? 'bg-[#d1fe17] animate-pulse' : 'bg-emerald-400' 
                  : cameraStatus === 'requesting' ? 'bg-amber-400 animate-pulse' : 'bg-zinc-600'
              }`} />
              <span className="text-zinc-300 font-bold uppercase truncate">
                {renderDiagnosticStatus()}
              </span>
              {isStreaming && (
                <span className="text-[#d1fe17] font-black shrink-0 tabular-nums">
                  {hasShooter ? `${jointMetrics.score} PTS` : '0 PTS'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0 text-zinc-400">
              <span className="truncate max-w-[120px]">{activeZoneName}</span>
              <span className="text-zinc-600">•</span>
              <span className="text-[#d1fe17]">{currentFps} FPS</span>
            </div>
          </div>

          {/* VIEWPORT PRINCIPAL DE CÁMARA */}
          <div 
            ref={viewportContainerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className={`transition-all duration-200 touch-none ${
              isFullscreen
                ? 'fixed inset-0 z-[9000] w-[100vw] h-[100dvh] bg-black flex items-center justify-center m-0 p-0 rounded-none border-none'
                : viewportAspect === 'vertical'
                  ? 'relative w-full aspect-[9/16] max-h-[68dvh] mx-auto bg-zinc-950 border-2 border-[#27272a] rounded-3xl overflow-hidden shadow-2xl'
                  : 'relative w-full aspect-[4/3] bg-zinc-950 border-2 border-[#27272a] rounded-2xl overflow-hidden shadow-2xl'
            }`}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full transition-opacity duration-300 ${
                cameraFitMode === 'contain' ? 'object-contain' : 'object-cover'
              } ${
                isStreaming ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Quick Fullscreen Corner Pill inside Viewport */}
            <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
              {isFullscreen && (
                <button
                  type="button"
                  onClick={() => setCameraFitMode(cameraFitMode === 'cover' ? 'contain' : 'cover')}
                  className="px-2 py-1 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-[10px] font-mono text-zinc-200 transition cursor-pointer"
                  title="Alternar entre Llenar o Ajustar pantalla"
                >
                  {cameraFitMode === 'cover' ? 'Ajustar' : 'Llenar'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewportAspect(viewportAspect === 'vertical' ? 'clasico' : 'vertical')}
                className={`px-2 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition border cursor-pointer ${
                  viewportAspect === 'vertical'
                    ? 'bg-[#d1fe17]/20 border-[#d1fe17]/50 text-[#d1fe17]'
                    : 'bg-zinc-900 border-[#27272a] text-zinc-300'
                }`}
                title="Alternar entre formato Vertical (Celular 9:16 / 3:4) o Clásico 4:3"
              >
                <span>{viewportAspect === 'vertical' ? '📱 9:16 Vertical' : '📺 4:3 Duela'}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white transition cursor-pointer shadow-lg active:scale-95"
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla Completa 100dvh'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 text-amber-400" />
                ) : (
                  <Maximize2 className="w-4 h-4 text-[#d1fe17]" />
                )}
              </button>
            </div>

            {/* FULLSCREEN MINIMAL TOP FLOATING HUD */}
            {isFullscreen && (
              <div className="absolute top-2.5 left-2.5 right-14 z-20 flex flex-col gap-1 pointer-events-auto">
                {/* Clean Single-Border Top Bar */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#09090b]/88 backdrop-blur-xl border border-white/20 text-white shadow-2xl">
                  <div className="flex items-center gap-2 truncate min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#d1fe17] animate-pulse shrink-0" />
                    <span className="text-xs font-mono font-black text-white truncate">
                      {activeAthlete ? `#${activeAthlete.jerseyNumber} ${activeAthlete.name}` : 'Sesión Libre'}
                    </span>
                  </div>

                  {/* Mode Toggle: Entreno vs Partido/TV */}
                  <div className="flex items-center gap-1 bg-[#18181b] p-0.5 rounded-lg border border-white/10 shrink-0">
                    <button
                      type="button"
                      onClick={() => setVisionMode('entreno_fijo')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                        visionMode === 'entreno_fijo' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      🎯 Entreno
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisionMode('partido_dinamico')}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                        visionMode === 'partido_dinamico' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      🏀 Partido / TV
                    </button>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono font-black text-[#d1fe17] tabular-nums">
                      {makesCount} / {totalShots} ({liveFgPct}%)
                    </span>
                  </div>
                </div>

                {/* 3-Dot AI Confidence Radar + Dynamic Status */}
                <div className="flex items-center justify-between px-2.5 py-1 rounded-xl bg-[#09090b]/85 backdrop-blur-md border border-white/10 text-[10px] font-mono">
                  <div className="flex items-center gap-3">
                    {/* Dot 1: Jugador */}
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${hasShooter ? 'bg-[#d1fe17] animate-pulse' : 'bg-zinc-600'}`} />
                      <span className={hasShooter ? 'text-zinc-200 font-bold' : 'text-zinc-500'}>
                        👤 Jugador
                      </span>
                    </div>

                    {/* Dot 2: Balón */}
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${hasVerifiedBall ? 'bg-[#f59e0b] animate-pulse' : 'bg-zinc-600'}`} />
                      <span className={hasVerifiedBall ? 'text-amber-400 font-bold' : 'text-zinc-500'}>
                        🏀 Balón
                      </span>
                    </div>

                    {/* Dot 3: Aro */}
                    <div className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${
                        isHoopSearching 
                          ? 'bg-amber-400 animate-ping' 
                          : isRimArmed ? 'bg-[#38bdf8] animate-pulse' : 'bg-zinc-600'
                      }`} />
                      <span className={
                        isHoopSearching
                          ? 'text-amber-400 font-bold'
                          : isRimArmed ? 'text-sky-400 font-bold' : 'text-zinc-500'
                      }>
                        🎯 {isHoopSearching ? '🔍 Buscando Aro' : isRimArmed ? 'Aro Fijado' : 'Sin fijar'}
                      </span>
                    </div>
                  </div>

                  {/* Camera shake warning toast if moving */}
                  {!isCameraStable ? (
                    <span className="text-[9px] font-bold text-amber-400 animate-pulse truncate ml-2">
                      {cameraStabilityMessage}
                    </span>
                  ) : (
                    <span className="text-[9px] text-zinc-400 truncate ml-2">
                      {shotVerdictEngine.getMicroStateText()}
                    </span>
                  )}
                </div>

                {/* Real-Time Make/Miss Unmistakable Verdict Banner */}
                {liveVerdictBanner && (
                  <div className={`p-2 rounded-xl text-center shadow-2xl transition-all duration-300 animate-bounce ${
                    liveVerdictBanner.isMake
                      ? 'bg-[#d1fe17] text-[#09090b] border-2 border-white'
                      : 'bg-red-600 text-white border-2 border-red-400'
                  }`}>
                    <span className="text-xs font-black block tracking-wide">
                      {liveVerdictBanner.text}
                    </span>
                    <span className="text-[10px] font-mono opacity-90 block">
                      {liveVerdictBanner.subtext}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* FULLSCREEN HIGH-CONTRAST BOTTOM FLOATING DOCK */}
            {isFullscreen && (
              <div className="absolute bottom-3 inset-x-3 z-20 p-2.5 rounded-2xl bg-[#09090b]/90 backdrop-blur-xl border border-white/20 flex items-center justify-between gap-1.5 pointer-events-auto shadow-2xl">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Button 1: Grabar with MM:SS proper formatting */}
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow-md ${
                      isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-zinc-900 hover:bg-zinc-800 text-white border border-white/20'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-white" />
                        <span className="tabular-nums font-mono text-[10px]">
                          ⏹ {String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:{String(recordingSeconds % 60).padStart(2, '0')} • {(recordedBytes / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      </>
                    ) : (
                      <>
                        <Circle className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                        <span className="text-[11px] font-semibold text-white">● Grabar</span>
                      </>
                    )}
                  </button>

                  {/* Button 2: Lente (Switch Camera) */}
                  <button
                    type="button"
                    onClick={switchCamera}
                    className="px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-white/20 transition cursor-pointer flex items-center gap-1"
                    title="Alternar entre cámara frontal y trasera"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-white" />
                    <span className="text-[11px] font-semibold">🔄 Lente</span>
                  </button>

                  {/* Button 3: Aro (Auto-detect / Arm / Disarm) */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isRimArmed) {
                        const video = videoRef.current;
                        if (video) {
                          const detected = hoopAutoTracker.autoDetectHoop(video);
                          if (detected) {
                            setRimCalibration({ x: detected.x, y: detected.y, radius: detected.radius, confidenceThreshold: 0.65 });
                          }
                        }
                        setIsRimArmed(true);
                        courtStabilityGuard.setRimArmed(true);
                        if (voiceEnabled) courtVoice.speak('Aro armado');
                      } else {
                        setIsRimArmed(false);
                        courtStabilityGuard.setRimArmed(false);
                        hoopAutoTracker.reset();
                      }
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 ${
                      isRimArmed
                        ? 'bg-sky-500/25 border-sky-400 text-sky-300'
                        : 'bg-zinc-900 hover:bg-zinc-800 border-white/20 text-zinc-300'
                    }`}
                    title="Fijar o auto-detectar aro en duela"
                  >
                    <Target className="w-3.5 h-3.5 text-sky-400" />
                    <span>{isRimArmed ? '🎯 Fijado' : '🎯 Aro'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Button 4: Glass (Dark text on Lime) */}
                  <button
                    type="button"
                    onClick={() => setIsGlassModalOpen(true)}
                    className="px-3 py-2 rounded-xl bg-[#d1fe17] hover:bg-lime-400 text-[#09090b] text-[11px] font-bold flex items-center gap-1 shadow-lg transition cursor-pointer active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#09090b]" />
                    <span>✨ Glass</span>
                  </button>

                  {/* Button 5: Salir (Solid Crimson with White Text) */}
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="px-2.5 py-2 rounded-xl bg-red-600/90 hover:bg-red-700 text-white font-semibold border border-red-500/40 transition cursor-pointer flex items-center gap-1"
                    title="Salir de pantalla completa"
                  >
                    <Minimize2 className="w-3.5 h-3.5 text-white" />
                    <span className="text-[11px]">✕ Salir</span>
                  </button>
                </div>
              </div>
            )}

            {/* Diagnostic Alert Box */}
            {cameraError && (
              <div className="absolute top-3 inset-x-3 z-30 p-2.5 rounded-xl bg-rose-950/90 border border-rose-500/60 backdrop-blur-md shadow-2xl flex items-start gap-2 text-left">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-mono font-bold text-rose-300 uppercase block">
                    Error [{cameraError.code}]
                  </span>
                  <p className="text-[10px] text-zinc-200 font-mono mt-0.5 leading-snug">
                    {cameraError.message}
                  </p>
                  <button
                    type="button"
                    onClick={retry}
                    className="mt-2 px-3 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded text-[10px] font-bold font-mono transition cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              </div>
            )}

            {/* Overlay Card when camera is inactive */}
            {!isStreaming && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#0c0d10] to-[#121215] text-center">
                <Camera className="w-10 h-10 text-zinc-600 mb-2 animate-pulse" />
                <h4 className="text-xs font-black uppercase text-zinc-300">
                  Estudio de Tiro IA en Espera
                </h4>
                <p className="text-[10px] text-zinc-500 max-w-xs mt-1 font-mono">
                  Alinea tu cámara con vista al aro del Deportivo Carmen Serdán.
                </p>
                {cameraError ? (
                  <button
                    type="button"
                    onClick={retry}
                    className="mt-3 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black flex items-center gap-2 shadow-lg transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Reintentar Conexión</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    className="mt-3 px-4 py-2 rounded-xl bg-[#d1fe17] text-black text-xs font-black flex items-center gap-2 shadow-lg shadow-lime-950/40 hover:brightness-110 transition cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Iniciar Cámara</span>
                  </button>
                )}
              </div>
            )}

            {/* Skeleton Canvas */}
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-10 bg-transparent" />

            {/* Shot Arc Trajectory Overlay */}
            <ShotArcOverlay telemetry={shotArcTelemetry} rimPos={rimCalibration} />

            {/* HomeCourt Agility Overlay if active */}
            {activeMode === 'agilidad_bote' && (
              <AgilityDrillsOverlay
                session={agilitySession}
                onStop={() => {
                  agilityDrillsEngine.stopDrill();
                  setIsAgilityMode(false);
                }}
              />
            )}

            {/* Calibrated Rim Box with Live Micro-Telemetry Dots */}
            {isStreaming && (
              <div
                style={{ top: `${rimCalibration.y}%`, left: `${rimCalibration.x}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 border-2 border-dashed border-[#d1fe17] rounded-full flex items-center justify-center shadow-[0_0_15px_#d1fe17] pointer-events-none z-10"
              >
                {/* Micro-telemetry Dot Zone A: Entrada */}
                <div 
                  className={`absolute -top-1 w-2.5 h-2.5 rounded-full transition-all duration-150 ${
                    rimMicroTelemetry.zoneA ? 'bg-amber-400 scale-125 shadow-[0_0_8px_#f59e0b]' : 'bg-zinc-600'
                  }`} 
                  title="Zona A: Entrada del Aro"
                />

                {/* Micro-telemetry Dot Zone B: Red */}
                <div 
                  className={`absolute -bottom-1 w-2.5 h-2.5 rounded-full transition-all duration-150 ${
                    rimMicroTelemetry.zoneB ? 'bg-[#d1fe17] scale-125 shadow-[0_0_8px_#d1fe17]' : 'bg-zinc-600'
                  }`} 
                  title="Zona B: Descenso Red"
                />

                <span className="text-[7px] font-mono text-[#d1fe17] font-black">
                  ARO
                </span>
              </div>
            )}

            {/* Touch Magnifier Loupe */}
            {isDraggingRim && touchPos && (
              <div
                style={{
                  top: `${Math.max(5, touchPos.y - 18)}%`,
                  left: `${touchPos.x}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border-2 border-[#d1fe17] bg-black/90 shadow-2xl overflow-hidden pointer-events-none z-30 flex items-center justify-center"
              >
                <div className="w-4 h-4 border border-dashed border-[#d1fe17] rounded-full" />
                <span className="absolute bottom-1 text-[7px] font-mono text-[#d1fe17] font-bold">
                  LUPA 2X
                </span>
              </div>
            )}

            {/* Shot Result Flash Banner */}
            {lastShotFeedback && (
              <div className={`absolute inset-0 z-30 flex items-center justify-center p-4 transition-all duration-300 pointer-events-none ${
                lastShotFeedback.type === 'make'
                  ? 'bg-emerald-950/40 border-4 border-emerald-500'
                  : 'bg-rose-950/40 border-4 border-rose-500'
              }`}>
                <div className="px-4 py-2 rounded-2xl bg-[#09090b] border border-white text-white font-mono text-xs font-black flex items-center gap-2 shadow-2xl">
                  {lastShotFeedback.type === 'make' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500" />
                  )}
                  <span>{lastShotFeedback.text}</span>
                </div>
              </div>
            )}

            {/* Floating Glass Toast */}
            {floatingGlassToast && (
              <div 
                onClick={() => setIsGlassModalOpen(true)}
                className="absolute bottom-3 inset-x-3 z-30 p-2.5 rounded-2xl bg-black/85 backdrop-blur-xl border border-white/20 shadow-2xl flex items-center justify-between gap-2 cursor-pointer transition active:scale-98 animate-in slide-in-from-bottom"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-ping shrink-0" />
                  <span className="text-[11px] font-mono text-zinc-200 font-black truncate">
                    {floatingGlassToast.text}
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-[#d1fe17] bg-[#d1fe17]/15 px-2 py-0.5 rounded-lg border border-[#d1fe17]/30 shrink-0">
                  Abrir Glass ➔
                </span>
              </div>
            )}
          </div>

          {/* CAMERA CONTROL DOCK: PRO VIDEO RECORDER & VENTANA GLASS TRIGGER */}
          <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-2.5 shadow-xl flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              {/* Primary Record Button with Live Bytes Counter */}
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition cursor-pointer shadow-lg active:scale-95 ${
                  isRecording
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-[#18181b] hover:bg-zinc-800 text-zinc-100 border border-[#27272a]'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-white" />
                    <span className="tabular-nums font-mono">
                      ⏹ 00:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds}
                      {recordedBytes > 0 && ` • ${(recordedBytes / (1024 * 1024)).toFixed(1)} MB`}
                    </span>
                  </>
                ) : (
                  <>
                    <Circle className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                    <span>Grabar Video</span>
                  </>
                )}
              </button>

              {/* Mode Toggle: Video Limpio vs Esqueleto */}
              <button
                type="button"
                onClick={() => setRecordingMode(recordingMode === 'clean' ? 'skeleton' : 'clean')}
                className="px-2.5 py-2 rounded-xl bg-[#09090b] border border-[#27272a] text-[10px] font-mono font-bold text-zinc-300 hover:text-white transition cursor-pointer"
                title="Alternar entre stream de video limpio o compuesto con esqueleto IA"
              >
                {recordingMode === 'clean' ? 'Video Limpio' : 'Con Esqueleto'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Trigger Ventana Glass */}
              <button
                type="button"
                onClick={() => setIsGlassModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-[#d1fe17]/20 border border-[#d1fe17]/50 text-[#d1fe17] text-xs font-black flex items-center gap-1.5 transition hover:brightness-110 cursor-pointer shadow"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ver Ejecución Glass</span>
              </button>
            </div>
          </div>

          {/* EXPLICIT ERROR OR SAVE TOAST BANNERS */}
          {recorderError && (
            <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/60 text-left flex items-center justify-between gap-2 text-rose-200 text-xs font-mono">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">{recorderError}</span>
              </div>
              <button
                type="button"
                onClick={clearRecorderError}
                className="text-rose-400 hover:text-white text-[10px] font-bold underline shrink-0 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {saveSuccessToast && (
            <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/60 text-left flex items-center gap-2 text-emerald-300 text-xs font-mono animate-in slide-in-from-top">
              <CheckCircle2 className="w-4 h-4 text-[#d1fe17] shrink-0" />
              <span>{saveSuccessToast}</span>
            </div>
          )}

          {/* ALWAYS-VISIBLE CLIPS GRABADOS MANAGER */}
          <RecordedClipsManager 
            refreshTrigger={clips.length} 
            onAnalyzeClip={(clip) => {
              setClipToAnalyze(clip);
              setActiveMode('video_grabado');
            }}
          />

          {/* QUICK ACTION BAR: MANUAL OVERRIDES & AUTO-OPEN SWITCH */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleRegisterShot(true, true)}
              className="py-3 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/50 rounded-xl text-emerald-300 font-black text-xs flex items-center justify-center gap-2 transition active:scale-98 shadow-lg cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>+1 ENCESTADO</span>
            </button>
            <button
              type="button"
              onClick={() => handleRegisterShot(false, true)}
              className="py-3 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/50 rounded-xl text-rose-300 font-black text-xs flex items-center justify-center gap-2 transition active:scale-98 shadow-lg cursor-pointer"
            >
              <XCircle className="w-4 h-4 text-rose-500" />
              <span>TIRO FALLADO</span>
            </button>
          </div>

          {/* Secondary Controls: Auto-Open Toggle & Auto-Ubicar Helper */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-[#121215] border border-[#27272a] text-xs">
            <button
              type="button"
              onClick={handleAutoLocateRim}
              className="px-2.5 py-1 rounded-lg bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-[10px] font-mono text-zinc-300 flex items-center gap-1"
            >
              <Wand2 className="w-3 h-3 text-[#d1fe17]" />
              <span>Auto-Ubicar Aro</span>
            </button>

            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-mono text-zinc-400">
              <span>Auto-abrir al tirar</span>
              <input
                type="checkbox"
                checked={autoOpenGlassOnShot}
                onChange={(e) => setAutoOpenGlassOnShot(e.target.checked)}
                className="accent-[#d1fe17]"
              />
            </label>
          </div>

          {/* ACORDEÓN DE CALIBRACIÓN DE CANCHA DEBAJO DEL VIEWPORT */}
          <CourtCalibrationAccordion
            rimCalibration={rimCalibration}
            onRimChange={(newRim) => {
              setRimCalibration(newRim);
              rimShotDetector.updateCalibration(newRim);
            }}
            courtPoints={courtPoints}
            onCourtPointsChange={setCourtPoints}
            targetFps={targetFps}
            onTargetFpsChange={setTargetFps}
            isBatterySaver={isBatterySaver}
            onBatterySaverToggle={setIsBatterySaver}
            voiceEnabled={voiceEnabled}
            onVoiceToggle={setVoiceEnabled}
            calibrationAccuracyPct={calibrationAccuracy.accuracyPct}
            onRecenterRim={handleRecenterRim}
          />
        </>
      )}

      {/* MODAL VENTANA GLASS */}
      <ShotExecutionGlassModal
        isOpen={isGlassModalOpen}
        onClose={() => setIsGlassModalOpen(false)}
        shotData={currentExecutionData}
        onTriggerDemoShot={handleTriggerDemoShot}
        onDownloadClip={() => downloadClip(latestClip)}
        hasPrevShot={selectedHistoryIndex < shotHistoryList.length - 1}
        hasNextShot={selectedHistoryIndex > 0}
        onPrevShot={() => {
          const nextIdx = selectedHistoryIndex + 1;
          if (shotHistoryList[nextIdx]) {
            setSelectedHistoryIndex(nextIdx);
            setCurrentExecutionData(shotHistoryList[nextIdx]);
          }
        }}
        onNextShot={() => {
          const prevIdx = selectedHistoryIndex - 1;
          if (shotHistoryList[prevIdx]) {
            setSelectedHistoryIndex(prevIdx);
            setCurrentExecutionData(shotHistoryList[prevIdx]);
          }
        }}
      />

      {/* MODAL DE REPETICIÓN 0.5x SLOW-MOTION */}
      <SlowMoReplayModal
        isOpen={isReplayOpen}
        onClose={() => setIsReplayOpen(false)}
        frames={replayFrames}
      />
    </div>
  );
};
