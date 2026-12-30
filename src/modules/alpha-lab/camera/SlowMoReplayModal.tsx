'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, 
  Play, 
  Pause, 
  RotateCcw, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  ShieldCheck,
  Activity,
  Layers
} from 'lucide-react';
import { RollingFrame } from '@/ai/vision/types';

interface SlowMoReplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  frames: RollingFrame[];
}

export const SlowMoReplayModal: React.FC<SlowMoReplayModalProps> = ({
  isOpen,
  onClose,
  frames,
}) => {
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.25 | 0.5 | 1.0>(0.5);
  const [showSkeleton, setShowSkeleton] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  const totalFrames = frames.length;

  // Reset frame index on open
  useEffect(() => {
    if (isOpen) {
      setCurrentFrameIndex(0);
      setIsPlaying(true);
    }
  }, [isOpen]);

  // Render current frame to canvas with 33-point Swish/Kima skeleton
  const renderFrame = useCallback((index: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !frames[index]) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frame = frames[index];
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // 1. Draw video/canvas snapshot
    if (frame.imageSnapshot) {
      try {
        if (typeof frame.imageSnapshot === 'object') {
          ctx.drawImage(frame.imageSnapshot as any, 0, 0, width, height);
        }
      } catch (e) {}
    } else {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Draw 33-point Swish/Kima Skeleton
    if (showSkeleton && frame.landmarks && frame.landmarks.length >= 33) {
      const lm = frame.landmarks;

      // Draw skeleton connection lines
      const connections: [number, number][] = [
        // Torso
        [11, 12], [11, 23], [12, 24], [23, 24],
        // Left arm
        [11, 13], [13, 15],
        // Right arm (shooting arm)
        [12, 14], [14, 16],
        // Left leg
        [23, 25], [25, 27], [27, 29], [29, 31],
        // Right leg
        [24, 26], [26, 28], [28, 30], [30, 32],
      ];

      ctx.strokeStyle = '#d1fe17';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';

      connections.forEach(([i, j]) => {
        const ptA = lm[i];
        const ptB = lm[j];
        if (ptA && ptB) {
          ctx.beginPath();
          ctx.moveTo(ptA.x * width, ptA.y * height);
          ctx.lineTo(ptB.x * width, ptB.y * height);
          ctx.stroke();
        }
      });

      // Draw joints
      lm.forEach((pt, idx) => {
        if (!pt) return;
        const px = pt.x * width;
        const py = pt.y * height;

        ctx.beginPath();
        // Highlight shooting elbow (14 or 13) and knee (26 or 25) in bright colors
        if (idx === 14 || idx === 13) {
          ctx.arc(px, py, 5, 0, 2 * Math.PI);
          ctx.fillStyle = frame.elbowAngleDeg <= 96 ? '#10b981' : '#f59e0b';
        } else if (idx === 26 || idx === 25) {
          ctx.arc(px, py, 5, 0, 2 * Math.PI);
          ctx.fillStyle = '#3b82f6';
        } else {
          ctx.arc(px, py, 3, 0, 2 * Math.PI);
          ctx.fillStyle = '#ffffff';
        }
        ctx.fill();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Annotate knee & elbow angles in canvas
      if (lm[14]) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(lm[14].x * width + 8, lm[14].y * height - 12, 60, 18);
        ctx.strokeStyle = '#d1fe17';
        ctx.strokeRect(lm[14].x * width + 8, lm[14].y * height - 12, 60, 18);
        ctx.fillStyle = '#d1fe17';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`Codo: ${frame.elbowAngleDeg}°`, lm[14].x * width + 12, lm[14].y * height + 1);
      }

      if (lm[26]) {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(lm[26].x * width + 8, lm[26].y * height - 12, 70, 18);
        ctx.strokeStyle = '#3b82f6';
        ctx.strokeRect(lm[26].x * width + 8, lm[26].y * height - 12, 70, 18);
        ctx.fillStyle = '#93c5fd';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`Rodilla: ${frame.kneeAngleDeg}°`, lm[26].x * width + 12, lm[26].y * height + 1);
      }
    }

    // 3. Draw detected ball box if present
    if (frame.ballBox) {
      const bx = frame.ballBox.x * width;
      const by = frame.ballBox.y * height;
      const bw = frame.ballBox.width * width;
      const bh = frame.ballBox.height * height;

      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);
    }
  }, [frames, showSkeleton]);

  // Handle Playback Loop
  useEffect(() => {
    if (!isOpen || !isPlaying || totalFrames === 0) {
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
      return;
    }

    // Base interval at 20fps is 50ms.
    // 0.5x speed -> 100ms per frame. 0.25x speed -> 200ms per frame.
    const intervalMs = Math.round(50 / playbackSpeed);

    playbackTimerRef.current = setInterval(() => {
      setCurrentFrameIndex(prev => {
        if (prev >= totalFrames - 1) {
          return 0; // Loop playback
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
    };
  }, [isOpen, isPlaying, playbackSpeed, totalFrames]);

  // Update canvas when frame index changes
  useEffect(() => {
    if (isOpen && totalFrames > 0) {
      renderFrame(currentFrameIndex);
    }
  }, [isOpen, currentFrameIndex, totalFrames, renderFrame]);

  if (!isOpen) return null;

  const currentFrame = frames[currentFrameIndex] || null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 select-none">
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-3.5 border-b border-[#27272a] flex items-center justify-between bg-gradient-to-r from-[#18181b] to-[#121215]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#d1fe17]/20 border border-[#d1fe17]/40 flex items-center justify-center text-[#d1fe17] text-xs font-black">
              0.5x
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-black text-white uppercase tracking-wider">
                  Repetición 0.5x Slow-Motion
                </h3>
                <span className="text-[8px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  ZERO-CLOUD
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 font-mono">
                Buffer rodante 4 seg • Esqueleto Swish/Kima 33 Puntos
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1c1d22] text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Canvas Viewport */}
        <div className="relative w-full aspect-[4/3] bg-black">
          <canvas
            ref={canvasRef}
            width={640}
            height={480}
            className="w-full h-full object-contain"
          />

          {/* Skeleton Toggle Button in Top Right */}
          <button
            onClick={() => setShowSkeleton(!showSkeleton)}
            className={`absolute top-2.5 right-2.5 px-2 py-1 rounded-lg text-[9px] font-mono font-bold backdrop-blur-md flex items-center gap-1 transition ${
              showSkeleton
                ? 'bg-[#d1fe17]/20 text-[#d1fe17] border border-[#d1fe17]/50'
                : 'bg-black/60 text-zinc-400 border border-zinc-700'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{showSkeleton ? 'Esqueleto ON' : 'Esqueleto OFF'}</span>
          </button>

          {/* Biomechanics Telemetry Strip */}
          {currentFrame && (
            <div className="absolute bottom-2.5 left-2.5 right-2.5 backdrop-blur-md bg-black/80 border border-[#27272a] p-2 rounded-xl flex items-center justify-around text-center">
              <div>
                <span className="text-[8px] font-mono uppercase text-zinc-500 block">Flexión Rodilla</span>
                <span className="text-xs font-mono font-bold text-blue-400">
                  {currentFrame.kneeAngleDeg}°
                </span>
              </div>
              <div className="w-[1px] h-6 bg-zinc-800" />
              <div>
                <span className="text-[8px] font-mono uppercase text-zinc-500 block">Alineación Codo</span>
                <span className={`text-xs font-mono font-bold ${
                  currentFrame.elbowAngleDeg <= 96 ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  {currentFrame.elbowAngleDeg}°
                </span>
              </div>
              <div className="w-[1px] h-6 bg-zinc-800" />
              <div>
                <span className="text-[8px] font-mono uppercase text-zinc-500 block">Altura Salto</span>
                <span className="text-xs font-mono font-bold text-[#d1fe17]">
                  {currentFrame.releaseHeightRatio}%
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Scrubber & Controls */}
        <div className="p-3.5 space-y-3 bg-[#09090b]">
          {/* Timeline Scrubber */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
              <span>Frame {currentFrameIndex + 1} de {totalFrames || 1}</span>
              <span>Velocidad: {playbackSpeed}x</span>
            </div>
            <input
              type="range"
              min="0"
              max={Math.max(0, totalFrames - 1)}
              value={currentFrameIndex}
              onChange={(e) => {
                setIsPlaying(false);
                setCurrentFrameIndex(Number(e.target.value));
              }}
              className="w-full accent-[#d1fe17] cursor-pointer"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-2">
            {/* Speed Toggles */}
            <div className="flex items-center gap-1 bg-[#121215] p-1 rounded-xl border border-[#27272a]">
              {([0.25, 0.5, 1.0] as const).map(speed => (
                <button
                  key={speed}
                  onClick={() => setPlaybackSpeed(speed)}
                  className={`px-2 py-0.8 rounded-lg text-[10px] font-mono font-bold transition ${
                    playbackSpeed === speed
                      ? 'bg-[#d1fe17] text-black shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>

            {/* Play/Pause & Step Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrameIndex(prev => Math.max(0, prev - 1));
                }}
                className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 text-zinc-300 border border-[#27272a] transition cursor-pointer"
                title="Frame Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="px-4 py-2 rounded-xl bg-[#d1fe17] hover:brightness-110 text-black font-black text-xs flex items-center gap-1.5 transition shadow-lg shadow-lime-950/40 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'PAUSA' : 'PLAY'}</span>
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentFrameIndex(prev => Math.min(totalFrames - 1, prev + 1));
                }}
                className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 text-zinc-300 border border-[#27272a] transition cursor-pointer"
                title="Frame Siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
