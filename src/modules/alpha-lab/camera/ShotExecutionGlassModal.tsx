'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  CheckCircle2, 
  XCircle, 
  Play, 
  Pause, 
  Download, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  Activity, 
  TrendingUp, 
  RotateCcw,
  Film,
  Zap
} from 'lucide-react';
import { RollingFrame } from '@/ai/vision/types';
import { RecordedClip } from '@/hooks/useSessionRecorder';

export interface ShotExecutionData {
  shotNumber: number;
  isMake: boolean;
  score: number;
  zoneName: string;
  kneeAngle: number;
  elbowAngle: number;
  releaseHeightRatio: number;
  detectedAngle: number;
  idealAngle: number;
  coachingCue: string;
  frames?: RollingFrame[];
  recordedClip?: RecordedClip | null;
  offsetDescription?: 'Centrado' | 'Corto en aro' | 'Largo en aro' | 'Desviado lateral';
  sessionHistory?: {
    shotNumber: number;
    isMake: boolean;
    offset: string;
    zoneName: string;
    timestampMs: number;
  }[];
  onOverrideLastShot?: (isMake: boolean) => void;
}

interface ShotExecutionGlassModalProps {
  isOpen: boolean;
  onClose: () => void;
  shotData: ShotExecutionData | null;
  onNextShot?: () => void;
  onPrevShot?: () => void;
  hasPrevShot?: boolean;
  hasNextShot?: boolean;
  onDownloadClip?: () => void;
  onTriggerDemoShot?: () => void;
}

export const ShotExecutionGlassModal: React.FC<ShotExecutionGlassModalProps> = ({
  isOpen,
  onClose,
  shotData,
  onNextShot,
  onPrevShot,
  hasPrevShot = false,
  hasNextShot = false,
  onDownloadClip,
  onTriggerDemoShot,
}) => {
  const [mounted, setMounted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.5 | 1.0>(0.5);
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  // Fallback demo data if no shot registered yet
  const displayData: ShotExecutionData = shotData || {
    shotNumber: 1,
    isMake: true,
    score: 92,
    zoneName: 'Triple Esquina Izquierda',
    kneeAngle: 116,
    elbowAngle: 89,
    releaseHeightRatio: 74,
    detectedAngle: 50,
    idealAngle: 51,
    coachingCue: 'Excelente tiro. Mantén la muñeca sostenida en el vértice (apex) y la flexión a 115°.',
    frames: [],
    recordedClip: null,
  };

  const isDemo = !shotData;

  const {
    shotNumber,
    isMake,
    score,
    zoneName,
    kneeAngle,
    elbowAngle,
    releaseHeightRatio,
    detectedAngle,
    idealAngle,
    coachingCue,
    frames = [],
    recordedClip,
  } = displayData;

  const totalFrames = frames.length;

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 select-none animate-in fade-in duration-200">
      {/* Dark blur backdrop */}
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-2xl transition-opacity cursor-pointer" 
        onClick={onClose} 
      />

      {/* Floating Glassmorphism Container with strict 375px mobile containment */}
      <div className="relative z-[100000] w-full max-w-[440px] max-h-[92dvh] sm:max-h-[90dvh] rounded-3xl bg-[#09090b]/90 backdrop-blur-2xl border border-white/15 shadow-[0_20px_80px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* 1. Sticky Glass Header */}
        <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 bg-white/[0.03]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-mono font-bold text-zinc-400 shrink-0">
              {isDemo ? 'Vista Previa' : `Tiro #${shotNumber}`}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-black border flex items-center gap-1 shrink-0 ${
              isMake
                ? 'bg-emerald-500/20 text-[#d1fe17] border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}>
              {isMake ? <CheckCircle2 className="w-3 h-3 text-[#d1fe17]" /> : <XCircle className="w-3 h-3 text-rose-400" />}
              <span>{isMake ? 'ENCESTADO' : 'FALLADO'}</span>
            </span>
            <span className="text-[10px] text-zinc-300 font-mono truncate hidden xs:inline">
              {zoneName}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-2 py-0.5 rounded-lg bg-black/60 border border-white/15 text-xs font-mono font-black text-[#d1fe17]">
              {score} PTS
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white transition cursor-pointer"
              aria-label="Cerrar ventana glass"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Scrollable Body */}
        <div className="p-3.5 space-y-3.5 overflow-y-auto flex-1 font-sans overscroll-contain">
          
          {/* Demo Alert if no shots */}
          {isDemo && (
            <div className="p-2.5 rounded-2xl bg-[#d1fe17]/10 border border-[#d1fe17]/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#d1fe17] shrink-0" />
                <span className="text-[10px] font-mono text-zinc-300">
                  Sin tiros registrados aún. Visualizando telemetría de calibración.
                </span>
              </div>
              {onTriggerDemoShot && (
                <button
                  type="button"
                  onClick={onTriggerDemoShot}
                  className="px-2.5 py-1 bg-[#d1fe17] hover:bg-lime-400 text-black text-[10px] font-black rounded-lg transition shrink-0 cursor-pointer flex items-center gap-1 shadow"
                >
                  <Zap className="w-3 h-3 fill-black" />
                  <span>Tiro Demo</span>
                </button>
              )}
            </div>
          )}

          {/* Clip / Slow-Mo 0.5x Player */}
          <div className="relative aspect-[16/9] w-full rounded-2xl bg-black/70 border border-white/10 overflow-hidden flex items-center justify-center shadow-inner">
            {recordedClip ? (
              <video
                src={recordedClip.url}
                playsInline
                autoPlay
                loop
                muted
                className="w-full h-full object-contain"
              />
            ) : totalFrames > 0 && frames[currentFrameIdx]?.imageSnapshot ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <span className="text-xs font-mono text-zinc-500">
                  Cuadro {currentFrameIdx + 1} / {totalFrames}
                </span>
              </div>
            ) : (
              <div className="text-center p-4">
                <Film className="w-8 h-8 text-[#d1fe17] mx-auto mb-1 animate-pulse" />
                <span className="text-xs text-zinc-300 font-mono block font-bold">
                  Repetición Slow-Mo 0.5x
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">
                  Búfer circular de video continuo activo
                </span>
              </div>
            )}

            {/* Micro Player Controls if frames exist */}
            {totalFrames > 1 && (
              <div className="absolute bottom-2 inset-x-2 p-1.5 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCurrentFrameIdx((i) => Math.max(0, i - 1))}
                    className="p-1 rounded bg-white/10 text-zinc-300"
                    title="-1 frame"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[10px] font-mono text-zinc-300 px-1">
                    {currentFrameIdx + 1}/{totalFrames}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentFrameIdx((i) => Math.min(totalFrames - 1, i + 1))}
                    className="p-1 rounded bg-white/10 text-zinc-300"
                    title="+1 frame"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPlaybackSpeed(playbackSpeed === 0.5 ? 1.0 : 0.5)}
                    className="px-2 py-0.5 rounded bg-white/10 text-[#d1fe17] text-[10px] font-mono font-bold"
                  >
                    {playbackSpeed}x
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Los 4 Pilares de Ejecución (2x2 Glass Bento Grid) */}
          <div className="grid grid-cols-2 gap-2 text-left">
            {/* Pilar 1: Flexión de Rodillas */}
            <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1">
              <span className="text-[9px] font-mono uppercase text-zinc-400 block font-bold">
                1. Flexión Rodillas
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-base font-black font-mono text-white tabular-nums">
                  {kneeAngle}°
                </span>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-bold ${
                  kneeAngle >= 105 && kneeAngle <= 128
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {kneeAngle >= 105 && kneeAngle <= 128 ? 'ÓPTIMA' : 'BAJA MÁS'}
                </span>
              </div>
              <span className="text-[8px] text-zinc-500 font-mono block">
                Rango ideal: 105° - 125°
              </span>
            </div>

            {/* Pilar 2: Estiramiento de Brazo */}
            <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1">
              <span className="text-[9px] font-mono uppercase text-zinc-400 block font-bold">
                2. Extensión Codo
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-base font-black font-mono text-white tabular-nums">
                  {elbowAngle}°
                </span>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-bold ${
                  elbowAngle >= 82 && elbowAngle <= 98
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {elbowAngle >= 82 && elbowAngle <= 98 ? 'ALINEADO' : 'AJUSTAR'}
                </span>
              </div>
              <span className="text-[8px] text-zinc-500 font-mono block">
                Rango set-point: 85° - 95°
              </span>
            </div>

            {/* Pilar 3: Muñequeo & Salto */}
            <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1">
              <span className="text-[9px] font-mono uppercase text-zinc-400 block font-bold">
                3. Muñequeo & Salto
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-base font-black font-mono text-white tabular-nums">
                  {releaseHeightRatio}%
                </span>
                <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                  APEX
                </span>
              </div>
              <span className="text-[8px] text-zinc-500 font-mono block">
                Vértice de elevación vertical
              </span>
            </div>

            {/* Pilar 4: Parábola Real vs. Ideal */}
            <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1">
              <span className="text-[9px] font-mono uppercase text-zinc-400 block font-bold">
                4. Parábola vs. Ideal
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-base font-black font-mono text-[#d1fe17] tabular-nums">
                  {detectedAngle}° <span className="text-zinc-500 text-xs">/ {idealAngle}°</span>
                </span>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-bold ${
                  Math.abs(detectedAngle - idealAngle) <= 3
                    ? 'bg-[#d1fe17]/20 text-[#d1fe17] border border-[#d1fe17]/30'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}>
                  {Math.abs(detectedAngle - idealAngle) <= 3 ? 'EXACTA' : `${detectedAngle > idealAngle ? '+BOMBEADA' : '+PLANA'}`}
                </span>
              </div>
              <span className="text-[8px] text-zinc-500 font-mono block">
                Cálculo balístico FIBA
              </span>
            </div>
          </div>

          {/* 4. Diagnóstico IA Directo */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-500/10 via-[#d1fe17]/10 to-transparent border border-[#d1fe17]/30 text-left space-y-1">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#d1fe17]" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#d1fe17] font-bold">
                Ajuste Inmediato para el Próximo Tiro:
              </span>
            </div>
            <p className="text-xs text-zinc-200 font-mono leading-relaxed">
              {coachingCue || 'Excelente alineación. Mantén la muñeca sostenida hasta que el balón toque la red.'}
            </p>
          </div>

          {/* HISTORIAL DE TIROS DE ESTA SESIÓN & OVERRIDE */}
          {displayData.sessionHistory && displayData.sessionHistory.length > 0 && (
            <div className="p-3 rounded-2xl bg-[#09090b]/80 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase font-bold text-zinc-300">
                  Historial de Tiros de esta Sesión ({displayData.sessionHistory.length})
                </span>
                {displayData.onOverrideLastShot && (
                  <div className="flex items-center gap-1 text-[9px] font-mono">
                    <span className="text-zinc-500">Corregir último:</span>
                    <button
                      type="button"
                      onClick={() => displayData.onOverrideLastShot!(true)}
                      className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500 hover:text-black font-bold transition cursor-pointer"
                    >
                      ✓ Encestó
                    </button>
                    <button
                      type="button"
                      onClick={() => displayData.onOverrideLastShot!(false)}
                      className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500 hover:text-white font-bold transition cursor-pointer"
                    >
                      ✗ Falló
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-28 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                {displayData.sessionHistory.slice(-10).reverse().map((s) => (
                  <div
                    key={s.shotNumber}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-white/[0.03] text-[10px] font-mono"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={s.isMake ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        #{s.shotNumber} {s.isMake ? '✅ Entró' : '❌ Falló'}
                      </span>
                      <span className="text-zinc-500">— {s.offset}</span>
                    </div>
                    <span className="text-zinc-400 truncate max-w-[110px]">{s.zoneName}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Descarga Rápida y Acciones de Clip */}
          {recordedClip && (
            <div className="p-3 rounded-2xl bg-[#121215] border border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-400 block uppercase">Clip Guardado</span>
                <span className="text-xs font-mono font-bold text-zinc-200 truncate block">
                  {recordedClip.filename}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onDownloadClip) {
                    onDownloadClip();
                  } else {
                    const a = document.createElement('a');
                    a.href = recordedClip.url;
                    a.download = recordedClip.filename;
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => document.body.removeChild(a), 1000);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#d1fe17] hover:bg-lime-400 text-black text-xs font-black flex items-center gap-1.5 shadow transition cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar</span>
              </button>
            </div>
          )}
        </div>

        {/* 5. Sticky Glass Footer Actions */}
        <div className="p-3 border-t border-white/10 bg-white/[0.03] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            {onDownloadClip && recordedClip && (
              <button
                type="button"
                onClick={onDownloadClip}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                title="Descargar clip de tiro"
              >
                <Download className="w-4 h-4 text-[#d1fe17]" />
                <span className="hidden xs:inline text-[10px] font-mono">Descargar</span>
              </button>
            )}

            {hasPrevShot && onPrevShot && (
              <button
                type="button"
                onClick={onPrevShot}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 cursor-pointer"
                title="Tiro anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}

            {hasNextShot && onNextShot && (
              <button
                type="button"
                onClick={onNextShot}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 cursor-pointer"
                title="Siguiente tiro"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#d1fe17] hover:bg-lime-400 text-black text-xs font-black transition shadow-lg shadow-lime-950/40 cursor-pointer active:scale-95"
          >
            Seguir Tirando ⚡
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
