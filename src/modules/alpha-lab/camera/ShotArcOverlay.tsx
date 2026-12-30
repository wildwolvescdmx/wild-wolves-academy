'use client';

import React from 'react';
import { ShotArcTelemetry } from '@/ai/vision/types';

interface ShotArcOverlayProps {
  telemetry: ShotArcTelemetry | null;
  rimPos: { x: number; y: number }; // Percentage 0-100
}

export const ShotArcOverlay: React.FC<ShotArcOverlayProps> = ({ telemetry, rimPos }) => {
  if (!telemetry || telemetry.points.length < 3) return null;

  const pts = telemetry.points;

  // Build SVG path
  // Note: points are normalized 0 to 1, we map to 100x100 viewBox
  const pathData = pts.reduce((acc, pt, index) => {
    const x = (pt.x * 100).toFixed(1);
    const y = (pt.y * 100).toFixed(1);
    return index === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  // Apex marker (lowest Y in screen space)
  let minY = 1;
  let apexPoint = pts[0];
  pts.forEach(p => {
    if (p.y < minY) {
      minY = p.y;
      apexPoint = p;
    }
  });

  const arcColor = telemetry.isOptimalArc ? '#d1fe17' : '#fbbf24';

  return (
    <div className="absolute inset-0 pointer-events-none z-15 overflow-hidden">
      {/* SVG Arc Trajectory Curve */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="arcGlow" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
            <stop offset="60%" stopColor={arcColor} stopOpacity="0.85" />
            <stop offset="100%" stopColor={arcColor} stopOpacity="1" />
          </linearGradient>
          <filter id="neonBlur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Glow backdrop stroke */}
        <path
          d={pathData}
          fill="none"
          stroke={arcColor}
          strokeWidth="1.2"
          strokeOpacity="0.4"
          filter="url(#neonBlur)"
        />

        {/* Crisp foreground stroke */}
        <path
          d={pathData}
          fill="none"
          stroke="url(#arcGlow)"
          strokeWidth="0.8"
          strokeDasharray="1.5 0.8"
        />

        {/* Apex Marker without blocking hoop */}
        {apexPoint && (
          <g transform={`translate(${(apexPoint.x * 100).toFixed(1)}, ${(apexPoint.y * 100).toFixed(1)})`}>
            <circle r="1.2" fill={arcColor} className="animate-pulse" />
            <circle r="2.2" fill="none" stroke={arcColor} strokeWidth="0.3" opacity="0.7" />
          </g>
        )}
      </svg>

      {/* Floating HUD Telemetry Pill (Release Angle, Speed, Peak Height) */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 backdrop-blur-md bg-black/80 border border-[#27272a] px-2.5 py-1.5 rounded-xl shadow-2xl">
        <div className="flex flex-col">
          <span className="text-[8px] font-mono uppercase text-zinc-500">Ángulo Salida</span>
          <span className={`text-xs font-mono font-black tabular-nums ${telemetry.isOptimalArc ? 'text-[#d1fe17]' : 'text-amber-400'}`}>
            {telemetry.releaseAngleDeg}° {telemetry.isOptimalArc ? 'Óptimo' : ''}
          </span>
        </div>
        <div className="w-[1px] h-6 bg-zinc-800" />
        <div className="flex flex-col">
          <span className="text-[8px] font-mono uppercase text-zinc-500">Velocidad</span>
          <span className="text-xs font-mono font-black text-white tabular-nums">
            {telemetry.releaseSpeedMps} m/s
          </span>
        </div>
        <div className="w-[1px] h-6 bg-zinc-800" />
        <div className="flex flex-col">
          <span className="text-[8px] font-mono uppercase text-zinc-500">Vértice Arco</span>
          <span className="text-xs font-mono font-black text-[#d1fe17] tabular-nums">
            {telemetry.peakHeightMeters}m
          </span>
        </div>
      </div>
    </div>
  );
};
