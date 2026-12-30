'use client';

import React, { useState, useMemo, useRef, useCallback } from 'react';
import { 
  Target, 
  Compass, 
  RotateCcw, 
  Eye, 
  ShieldAlert, 
  Zap, 
  Sliders, 
  Sparkles, 
  ArrowUpRight, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Layers,
  Activity
} from 'lucide-react';
import { 
  CourtClickCoordinate, 
  CourtZoneId, 
  DefensivePressureLevel, 
  ShotPhysicsResult,
  AthleteDNA 
} from '@/types/wildwolves';
import { 
  solveShotPhysics, 
  SHOT_CONSTANTS, 
  ZONE_PHYSICS_PRESETS 
} from '@/ai/shotPhysicsEngine';

interface PhysicsShotMapProps {
  initialAthleteHeightCm?: number;
  athleteDna?: AthleteDNA;
  onSelectCoordinate?: (coord: CourtClickCoordinate, result: ShotPhysicsResult) => void;
}

export default function PhysicsShotMap({
  initialAthleteHeightCm = 175,
  athleteDna,
  onSelectCoordinate
}: PhysicsShotMapProps) {
  // ─── Interactive Physics State ────────────────────────────────
  const [shooterPos, setShooterPos] = useState<{ x: number; y: number }>({ x: 0, y: 5.2 }); // Frontal mid-range
  const [athleteHeightCm, setAthleteHeightCm] = useState<number>(initialAthleteHeightCm);
  const [matchup, setMatchup] = useState<DefensivePressureLevel>('sin_marca');
  const [teachMode, setTeachMode] = useState<'tablero' | 'aro_directo'>('aro_directo');
  const [selectedRing, setSelectedRing] = useState<'all' | 'verde' | 'azul' | 'dorado' | 'morado'>('all');
  const [isDragging, setIsDragging] = useState(false);

  const svgCourtRef = useRef<SVGSVGElement | null>(null);

  // ─── Real-time Physics Computation ───────────────────────────
  const courtCoordinate: CourtClickCoordinate = useMemo(() => {
    // Basket rim is at (0, 1.575m) in court coordinates
    const rimX = 0;
    const rimY = 1.575;
    const dx = shooterPos.x - rimX;
    const dy = shooterPos.y - rimY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Azimuth: 90° is directly in front of the rim
    let azimuth = 90;
    if (dist > 0.05) {
      azimuth = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    }

    return {
      x: Number(shooterPos.x.toFixed(2)),
      y: Number(shooterPos.y.toFixed(2)),
      distanceToRimM: Number(dist.toFixed(2)),
      angleDeg: azimuth
    };
  }, [shooterPos]);

  const physicsResult: ShotPhysicsResult = useMemo(() => {
    return solveShotPhysics({
      coordinate: courtCoordinate,
      dna: athleteDna,
      athleteHeightCm,
      matchup,
      forceBankShot: teachMode === 'tablero'
    });
  }, [courtCoordinate, athleteDna, athleteHeightCm, matchup, teachMode]);

  // ─── Pointer & Drag Handlers ─────────────────────────────────
  const handlePointerMoveOrClick = useCallback((event: React.PointerEvent<SVGSVGElement>) => {
    if (!svgCourtRef.current) return;
    const rect = svgCourtRef.current.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // SVG ViewBox is: x from -7.5 to +7.5 (width 15m), y from 0 to 14 (height 14m)
    const courtX = (clickX / rect.width) * 15 - 7.5;
    const courtY = (clickY / rect.height) * 14;

    // Clamp coordinates to court bounds (safe margin around baseline)
    const clampedX = Math.max(-6.8, Math.min(6.8, courtX));
    const clampedY = Math.max(1.8, Math.min(13.5, courtY));

    const nextPos = { x: Number(clampedX.toFixed(2)), y: Number(clampedY.toFixed(2)) };
    setShooterPos(nextPos);

    if (onSelectCoordinate) {
      onSelectCoordinate(
        {
          x: nextPos.x,
          y: nextPos.y,
          distanceToRimM: courtCoordinate.distanceToRimM,
          angleDeg: courtCoordinate.angleDeg
        },
        physicsResult
      );
    }
  }, [courtCoordinate, physicsResult, onSelectCoordinate]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    setIsDragging(true);
    handlePointerMoveOrClick(e);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDragging) {
      handlePointerMoveOrClick(e);
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  // ─── Quick Sector Jumps ──────────────────────────────────────
  const PRESET_SECTORS = [
    { label: 'Tablero 45° Der', x: 2.1, y: 3.2, mode: 'tablero' as const, ring: 'verde' },
    { label: 'Tablero 45° Izq', x: -2.1, y: 3.2, mode: 'tablero' as const, ring: 'verde' },
    { label: 'Flotadora Pintura', x: 0, y: 3.4, mode: 'aro_directo' as const, ring: 'verde' },
    { label: 'Tiro Libre (4.57m)', x: 0, y: 6.0, mode: 'aro_directo' as const, ring: 'azul' },
    { label: 'Codo Derecho', x: 2.4, y: 5.8, mode: 'aro_directo' as const, ring: 'azul' },
    { label: 'Codo Izquierdo', x: -2.4, y: 5.8, mode: 'aro_directo' as const, ring: 'azul' },
    { label: 'Media Esquina Der', x: 4.8, y: 3.0, mode: 'aro_directo' as const, ring: 'azul' },
    { label: 'Triple Frontal (6.75m)', x: 0, y: 8.3, mode: 'aro_directo' as const, ring: 'dorado' },
    { label: 'Triple 45° Der', x: 4.6, y: 6.4, mode: 'aro_directo' as const, ring: 'dorado' },
    { label: 'Triple 45° Izq', x: -4.6, y: 6.4, mode: 'aro_directo' as const, ring: 'dorado' },
    { label: 'Triple Esquina Der', x: 6.5, y: 2.8, mode: 'aro_directo' as const, ring: 'dorado' },
    { label: 'Triple Esquina Izq', x: -6.5, y: 2.8, mode: 'aro_directo' as const, ring: 'dorado' },
    { label: 'Logo Deep (9.5m)', x: 0, y: 11.0, mode: 'aro_directo' as const, ring: 'morado' },
    { label: 'Logo Deep 45° (10.2m)', x: 5.5, y: 10.2, mode: 'aro_directo' as const, ring: 'morado' }
  ];

  // ─── 2D Side-View Parabola Scaling ───────────────────────────
  const sideViewSvg = useMemo(() => {
    const width = 360;
    const height = 180;
    const padX = 35;
    const padY = 25;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    const maxD = Math.max(10, physicsResult.distanceToRimM * 1.15);
    const maxH = Math.max(5.5, physicsResult.apexHeightM * 1.15);

    const scaleX = (x: number) => padX + (x / maxD) * plotW;
    const scaleY = (y: number) => height - padY - (y / maxH) * plotH;

    // Convert optimal curve to SVG path
    const optPath = physicsResult.trajectoryCurve.reduce((acc, pt, i) => {
      const sx = scaleX(pt.x);
      const sy = scaleY(pt.y);
      return i === 0 ? `M ${sx} ${sy}` : `${acc} L ${sx} ${sy}`;
    }, '');

    // Convert flat comparison curve to SVG path
    const flatPath = physicsResult.flatTrajectoryCurve.reduce((acc, pt, i) => {
      const sx = scaleX(pt.x);
      const sy = scaleY(pt.y);
      return i === 0 ? `M ${sx} ${sy}` : `${acc} L ${sx} ${sy}`;
    }, '');

    // Rim position at x = distanceToRimM, y = 3.05m
    const rimSvgX = scaleX(physicsResult.distanceToRimM);
    const rimSvgY = scaleY(SHOT_CONSTANTS.RIM_HEIGHT_M);
    const releaseSvgX = scaleX(0);
    const releaseSvgY = scaleY(physicsResult.releaseHeightM);

    // Apex point
    const apexPt = physicsResult.trajectoryCurve.reduce(
      (max, p) => (p.y > max.y ? p : max),
      physicsResult.trajectoryCurve[0] || { x: 0, y: 0 }
    );
    const apexSvgX = scaleX(apexPt.x);
    const apexSvgY = scaleY(apexPt.y);

    return {
      width,
      height,
      optPath,
      flatPath,
      rimSvgX,
      rimSvgY,
      releaseSvgX,
      releaseSvgY,
      apexSvgX,
      apexSvgY,
      groundY: scaleY(0),
      scaleX,
      scaleY
    };
  }, [physicsResult]);

  return (
    <div className="w-full space-y-4">
      {/* ─── BANNER PRINCIPAL ─────────────────────────────────────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-[#d1fe17]/20 border border-[#d1fe17]/40 flex items-center justify-center text-[#d1fe17]">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-tight text-white flex items-center gap-2">
                Simulador Balístico FIBA <span className="text-[#d1fe17] text-xs font-mono">Wild Wolves</span>
              </h2>
              <p className="text-[10px] text-zinc-400 font-mono">
                Carmen Serdán • Resuelve parábola, apertura útil y backspin en tiempo real
              </p>
            </div>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-[#d1fe17]/10 border border-[#d1fe17]/30 text-[#d1fe17] font-bold">
            FIBA H: 3.05m
          </span>
        </div>

        {/* CONTROLES SUPERIORES: ESTATURA Y MATCHUP */}
        <div className="mt-3 pt-3 border-t border-[#27272a] grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Slider Estatura */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-zinc-400 flex items-center gap-1">
                <Sliders className="w-3 h-3 text-[#d1fe17]" />
                Estatura Tirador:
              </span>
              <span className="text-white font-bold text-xs">{athleteHeightCm} cm ({(athleteHeightCm / 100).toFixed(2)}m)</span>
            </div>
            <input
              type="range"
              min={150}
              max={195}
              step={1}
              value={athleteHeightCm}
              onChange={(e) => setAthleteHeightCm(Number(e.target.value))}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#d1fe17]"
            />
            <div className="flex justify-between text-[8px] font-mono text-zinc-400">
              <span>1.50m (U12)</span>
              <span>1.70m Promedio</span>
              <span>1.95m Poste</span>
            </div>
          </div>

          {/* Selector Matchup / Presión Defensiva */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-zinc-400 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3 text-amber-400" />
                Matchup / Marca:
              </span>
              <span className="text-amber-400 font-bold text-[10px] uppercase">
                {matchup === 'sin_marca' && 'Lanzamiento Libre'}
                {matchup === 'defensor_igual' && 'Defensor Igual'}
                {matchup === 'chaparrito_vs_alto' && 'Chaparrito vs Alto (+20cm)'}
                {matchup === 'alto_vs_chaparrito' && 'Alto vs Chaparrito (-20cm)'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'sin_marca', label: 'Sin Marca' },
                { id: 'defensor_igual', label: 'Igual' },
                { id: 'chaparrito_vs_alto', label: 'Vs Alto' },
                { id: 'alto_vs_chaparrito', label: 'Vs Bajo' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMatchup(m.id as DefensivePressureLevel)}
                  className={`text-[9px] font-mono py-1 rounded-lg border transition-all ${
                    matchup === m.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300 font-bold'
                      : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* TEACH-FIRST MODE TOGGLE: TABLERO VS ARO DIRECTO */}
        <div className="mt-3 flex items-center justify-between bg-[#18181b] p-2 rounded-xl border border-zinc-800">
          <div className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-[#d1fe17]" />
            <span className="text-[11px] font-mono text-zinc-200 font-bold">
              Pedagogía Teach-First:
            </span>
          </div>
          <div className="flex items-center gap-1 bg-[#09090b] p-0.5 rounded-lg border border-zinc-800">
            <button
              onClick={() => setTeachMode('tablero')}
              className={`px-2.5 py-1 text-[10px] font-mono rounded-md font-bold transition-all ${
                teachMode === 'tablero'
                  ? 'bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Modo 1: Tablero
            </button>
            <button
              onClick={() => setTeachMode('aro_directo')}
              className={`px-2.5 py-1 text-[10px] font-mono rounded-md font-bold transition-all ${
                teachMode === 'aro_directo'
                  ? 'bg-[#d1fe17]/20 border border-[#d1fe17]/50 text-[#d1fe17] shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Modo 2: Aro Directo
            </button>
          </div>
        </div>
      </div>

      {/* ─── CANCHA INTERACTIVA CON ANILLOS Y DRAG ANYWHERE ───────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-ping" />
            <span className="text-xs font-mono font-bold text-white uppercase">
              Duela FIBA • Toca o Arrastra a Cualquier Punto
            </span>
          </div>
          <span className="text-[10px] font-mono text-zinc-400">
            D: <strong className="text-[#d1fe17]">{courtCoordinate.distanceToRimM}m</strong> | ∠ <strong className="text-[#d1fe17]">{courtCoordinate.angleDeg}°</strong>
          </span>
        </div>

        {/* LEYENDA DE LOS 4 ANILLOS */}
        <div className="grid grid-cols-4 gap-1.5 mb-2 text-[9px] font-mono">
          <button 
            onClick={() => setSelectedRing(selectedRing === 'verde' ? 'all' : 'verde')}
            className={`p-1 rounded-lg border flex items-center gap-1 justify-center ${
              selectedRing === 'verde' ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' : 'bg-emerald-950/20 border-emerald-900/50 text-emerald-400'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Tablero Corto (1.5-4m)</span>
          </button>
          <button 
            onClick={() => setSelectedRing(selectedRing === 'azul' ? 'all' : 'azul')}
            className={`p-1 rounded-lg border flex items-center gap-1 justify-center ${
              selectedRing === 'azul' ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300' : 'bg-cyan-950/20 border-cyan-900/50 text-cyan-400'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span>Media (4-6.5m)</span>
          </button>
          <button 
            onClick={() => setSelectedRing(selectedRing === 'dorado' ? 'all' : 'dorado')}
            className={`p-1 rounded-lg border flex items-center gap-1 justify-center ${
              selectedRing === 'dorado' ? 'bg-amber-500/20 border-amber-400 text-amber-300' : 'bg-amber-950/20 border-amber-900/50 text-amber-400'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>Triples (6.75m)</span>
          </button>
          <button 
            onClick={() => setSelectedRing(selectedRing === 'morado' ? 'all' : 'morado')}
            className={`p-1 rounded-lg border flex items-center gap-1 justify-center ${
              selectedRing === 'morado' ? 'bg-purple-500/20 border-purple-400 text-purple-300' : 'bg-purple-950/20 border-purple-900/50 text-purple-400'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
            <span>Profundo (9-14m)</span>
          </button>
        </div>

        {/* SVG HALF-COURT (15m ancho x 14m largo) */}
        <div className="relative w-full aspect-[15/13] bg-[#0c0c0e] rounded-xl border border-zinc-800 overflow-hidden touch-none select-none">
          <svg
            ref={svgCourtRef}
            viewBox="-7.5 0 15 13.5"
            className="w-full h-full cursor-crosshair"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <defs>
              <radialGradient id="ringGreenGrad" cx="0" cy="1.575" r="4.0" gradientUnits="userSpaceOnUse">
                <stop offset="35%" stopColor="#10b981" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
              </radialGradient>
              <radialGradient id="ringBlueGrad" cx="0" cy="1.575" r="6.5" gradientUnits="userSpaceOnUse">
                <stop offset="60%" stopColor="#06b6d4" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.03" />
              </radialGradient>
              <radialGradient id="ringGoldGrad" cx="0" cy="1.575" r="8.5" gradientUnits="userSpaceOnUse">
                <stop offset="75%" stopColor="#f59e0b" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.03" />
              </radialGradient>
              <radialGradient id="ringPurpleGrad" cx="0" cy="1.575" r="13.5" gradientUnits="userSpaceOnUse">
                <stop offset="65%" stopColor="#a855f7" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#a855f7" stopOpacity="0.02" />
              </radialGradient>
            </defs>

            {/* Duela Court Floor Grid */}
            <rect x="-7.5" y="0" width="15" height="13.5" fill="#09090b" />

            {/* Ring 4: Morado Rango Profundo 9m-14m */}
            <circle cx="0" cy="1.575" r="13.0" fill="url(#ringPurpleGrad)" stroke="#a855f7" strokeWidth="0.04" strokeDasharray="0.1 0.1" opacity={selectedRing === 'all' || selectedRing === 'morado' ? 0.9 : 0.2} />

            {/* Ring 3: Dorado Triples 6.5m-8.5m */}
            <circle cx="0" cy="1.575" r="8.2" fill="url(#ringGoldGrad)" stroke="#f59e0b" strokeWidth="0.04" strokeDasharray="0.1 0.1" opacity={selectedRing === 'all' || selectedRing === 'dorado' ? 0.9 : 0.2} />

            {/* Ring 2: Azul Media 4m-6.5m */}
            <circle cx="0" cy="1.575" r="6.5" fill="url(#ringBlueGrad)" stroke="#06b6d4" strokeWidth="0.04" strokeDasharray="0.1 0.1" opacity={selectedRing === 'all' || selectedRing === 'azul' ? 0.9 : 0.2} />

            {/* Ring 1: Verde Tablero Corto 1.5m-4m */}
            <circle cx="0" cy="1.575" r="4.0" fill="url(#ringGreenGrad)" stroke="#10b981" strokeWidth="0.04" strokeDasharray="0.1 0.1" opacity={selectedRing === 'all' || selectedRing === 'verde' ? 0.9 : 0.2} />

            {/* FIBA Key / Pintura (4.9m wide x 5.8m deep) */}
            <rect x="-2.45" y="0" width="4.9" height="5.8" fill="none" stroke="#27272a" strokeWidth="0.08" />
            {/* Free Throw Circle (r = 1.8m at y = 5.8m) */}
            <circle cx="0" cy="5.8" r="1.8" fill="none" stroke="#27272a" strokeWidth="0.08" strokeDasharray="0.2 0.2" />

            {/* FIBA 3-Point Line (6.75m arc, corners at 6.6m, baseline offset 1.575) */}
            <path
              d="M -6.6 0 L -6.6 3.0 A 6.75 6.75 0 0 0 6.6 3.0 L 6.6 0"
              fill="none"
              stroke="#e4e4e7"
              strokeWidth="0.09"
              opacity="0.8"
            />

            {/* Restricted Area Arc (r = 1.25m from rim center) */}
            <path
              d="M -1.25 1.575 A 1.25 1.25 0 0 0 1.25 1.575"
              fill="none"
              stroke="#52525b"
              strokeWidth="0.06"
            />

            {/* Backboard at y = 1.20m (1.80m wide) */}
            <line x1="-0.9" y1="1.20" x2="0.9" y2="1.20" stroke="#d1fe17" strokeWidth="0.14" />

            {/* Rim Support & Rim Ring at (0, 1.575) diameter ~0.457m */}
            <line x1="0" y1="1.20" x2="0" y2="1.35" stroke="#f97316" strokeWidth="0.08" />
            <circle cx="0" cy="1.575" r="0.2285" fill="#f97316" fillOpacity="0.3" stroke="#f97316" strokeWidth="0.08" />

            {/* Line from Rim to Shooter Position */}
            <line
              x1="0"
              y1="1.575"
              x2={shooterPos.x}
              y2={shooterPos.y}
              stroke="#d1fe17"
              strokeWidth="0.05"
              strokeDasharray="0.15 0.15"
              opacity="0.7"
            />

            {/* Bank Target highlight if viable or selected */}
            {physicsResult.isBankShotPossible && (
              <g>
                <circle cx={shooterPos.x > 0 ? 0.25 : -0.25} cy="1.20" r="0.18" fill="#10b981" fillOpacity="0.8">
                  <animate attributeName="r" values="0.12;0.22;0.12" dur="1.5s" repeatCount="indefinite" />
                </circle>
                <text x={shooterPos.x > 0 ? 0.5 : -2.2} y="1.0" fill="#10b981" fontSize="0.35" fontFamily="monospace" fontWeight="bold">
                  Cuadro Tablero
                </text>
              </g>
            )}

            {/* Current Shooter Position Puck (Draggable) */}
            <g transform={`translate(${shooterPos.x}, ${shooterPos.y})`}>
              {/* Outer pulsing ring */}
              <circle r="0.65" fill="#d1fe17" fillOpacity="0.15">
                <animate attributeName="r" values="0.45;0.75;0.45" dur="2s" repeatCount="indefinite" />
              </circle>
              {/* Main puck */}
              <circle r="0.38" fill="#d1fe17" stroke="#000000" strokeWidth="0.08" className="shadow-lg" />
              {/* Basketball icon lines */}
              <circle r="0.22" fill="none" stroke="#000000" strokeWidth="0.04" />
              <line x1="-0.22" y1="0" x2="0.22" y2="0" stroke="#000000" strokeWidth="0.04" />
              <line x1="0" y1="-0.22" x2="0" y2="0.22" stroke="#000000" strokeWidth="0.04" />

              {/* Tag Label */}
              <rect x="-1.8" y="0.55" width="3.6" height="0.8" rx="0.2" fill="#09090b" fillOpacity="0.9" stroke="#d1fe17" strokeWidth="0.03" />
              <text x="0" y="1.1" textAnchor="middle" fill="#ffffff" fontSize="0.38" fontFamily="monospace" fontWeight="bold">
                {courtCoordinate.distanceToRimM}m • {physicsResult.optimalAngleDeg}°
              </text>
            </g>
          </svg>
        </div>

        {/* CHIPS RÁPIDOS DE SECTORES */}
        <div className="mt-2.5">
          <span className="text-[10px] font-mono text-zinc-400 block mb-1">
            Accesos Rápidos a Sectores Clave:
          </span>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {PRESET_SECTORS.map((sec, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setShooterPos({ x: sec.x, y: sec.y });
                  setTeachMode(sec.mode);
                }}
                className={`text-[9px] font-mono px-2 py-1 rounded-lg border whitespace-nowrap shrink-0 transition-all ${
                  Math.abs(shooterPos.x - sec.x) < 0.2 && Math.abs(shooterPos.y - sec.y) < 0.2
                    ? 'bg-[#d1fe17] text-black font-black border-[#d1fe17]'
                    : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── 2D SIDE-VIEW PARÁBOLA COMPARATIVA (FLAT VS ÓPTIMA) ─────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#d1fe17]" />
            <h3 className="text-xs font-mono font-black uppercase text-white">
              Corte Balístico Lateral 2D (Side-View)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[9px] font-mono">
            <span className="flex items-center gap-1 text-[#d1fe17]">
              <span className="w-3 h-0.5 bg-[#d1fe17]" /> Parábola Wild Wolves ({physicsResult.optimalAngleDeg}°)
            </span>
            <span className="flex items-center gap-1 text-red-400">
              <span className="w-3 h-0.5 bg-red-400 border-b border-dashed border-red-400" /> Tiro Plano
            </span>
          </div>
        </div>

        {/* SVG GRÁFICA PARABÓLICA */}
        <div className="w-full bg-[#09090b] rounded-xl border border-zinc-800 p-2 overflow-hidden">
          <svg viewBox={`0 0 ${sideViewSvg.width} ${sideViewSvg.height}`} className="w-full h-auto">
            {/* Grid horizontal lines */}
            <line x1="35" y1={sideViewSvg.scaleY(0)} x2={sideViewSvg.width - 20} y2={sideViewSvg.scaleY(0)} stroke="#27272a" strokeWidth="1" />
            <line x1="35" y1={sideViewSvg.scaleY(SHOT_CONSTANTS.RIM_HEIGHT_M)} x2={sideViewSvg.width - 20} y2={sideViewSvg.scaleY(SHOT_CONSTANTS.RIM_HEIGHT_M)} stroke="#3f3f46" strokeWidth="0.8" strokeDasharray="3 3" />

            {/* Suelo y Altura Rim Markers */}
            <text x="5" y={sideViewSvg.scaleY(0) + 4} fill="#71717a" fontSize="8" fontFamily="monospace">0m</text>
            <text x="0" y={sideViewSvg.scaleY(SHOT_CONSTANTS.RIM_HEIGHT_M) + 3} fill="#f59e0b" fontSize="8" fontFamily="monospace">3.05m</text>

            {/* Shooter Figure at x=0 */}
            <g transform={`translate(${sideViewSvg.releaseSvgX}, ${sideViewSvg.groundY})`}>
              {/* Legs & Torso */}
              <line x1="0" y1="0" x2="0" y2={-(sideViewSvg.groundY - sideViewSvg.scaleY(athleteHeightCm / 100))} stroke="#71717a" strokeWidth="2.5" />
              {/* Head */}
              <circle cx="0" cy={-(sideViewSvg.groundY - sideViewSvg.scaleY(athleteHeightCm / 100)) - 4} r="3" fill="#71717a" />
              {/* Extended Release Arm */}
              <line 
                x1="0" 
                y1={-(sideViewSvg.groundY - sideViewSvg.scaleY(athleteHeightCm / 100))} 
                x2="3" 
                y2={-(sideViewSvg.groundY - sideViewSvg.releaseSvgY)} 
                stroke="#d1fe17" 
                strokeWidth="1.8" 
              />
              <circle cx="3" cy={-(sideViewSvg.groundY - sideViewSvg.releaseSvgY)} r="2.5" fill="#d1fe17" />
            </g>

            {/* Rim Basket Assembly at rimSvgX */}
            <g transform={`translate(${sideViewSvg.rimSvgX}, 0)`}>
              {/* Backboard vertical line */}
              <line 
                x1="4" 
                y1={sideViewSvg.scaleY(3.95)} 
                x2="4" 
                y2={sideViewSvg.scaleY(2.90)} 
                stroke="#e4e4e7" 
                strokeWidth="3" 
              />
              {/* Rim ring horizontal */}
              <line 
                x1="-6" 
                y1={sideViewSvg.rimSvgY} 
                x2="4" 
                y2={sideViewSvg.rimSvgY} 
                stroke="#f97316" 
                strokeWidth="2.5" 
              />
              {/* Net indicator */}
              <polygon 
                points={`-6,${sideViewSvg.rimSvgY} 4,${sideViewSvg.rimSvgY} 1,${sideViewSvg.rimSvgY + 12} -3,${sideViewSvg.rimSvgY + 12}`} 
                fill="#ffffff" 
                fillOpacity="0.2" 
                stroke="#ffffff" 
                strokeWidth="0.5" 
                strokeDasharray="2 2" 
              />
            </g>

            {/* Flat Comparison Curve (Dashed Red) */}
            {sideViewSvg.flatPath && (
              <path
                d={sideViewSvg.flatPath}
                fill="none"
                stroke="#ef4444"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                opacity="0.8"
              />
            )}

            {/* Optimal Parabola (Glowing Neon-Lime) */}
            <path
              d={sideViewSvg.optPath}
              fill="none"
              stroke="#d1fe17"
              strokeWidth="2.8"
              className="filter drop-shadow-[0_0_6px_rgba(209,254,23,0.6)]"
            />

            {/* Apex Marker */}
            <circle cx={sideViewSvg.apexSvgX} cy={sideViewSvg.apexSvgY} r="3" fill="#d1fe17" />
            <text
              x={sideViewSvg.apexSvgX}
              y={sideViewSvg.apexSvgY - 6}
              textAnchor="middle"
              fill="#d1fe17"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="bold"
            >
              Apex: {physicsResult.apexHeightM}m
            </text>

            {/* Entry Angle Indicator */}
            <text
              x={sideViewSvg.rimSvgX - 10}
              y={sideViewSvg.rimSvgY - 14}
              textAnchor="end"
              fill="#ffffff"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="bold"
            >
              Entrada: {physicsResult.entryAngleDeg}°
            </text>
          </svg>
        </div>

        {/* COMPARACIÓN DE APERTURA ÚTIL (DIÁMETRO) */}
        <div className="mt-2.5 p-2 rounded-xl bg-[#18181b] border border-zinc-800 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d1fe17]" />
            <span className="text-zinc-300">
              Apertura Útil del Aro: <strong className="text-white">{physicsResult.usefulRimDiameterCm} cm</strong>
            </span>
          </div>
          <span className="text-[10px] text-zinc-400">
            vs Balón #{athleteDna?.gender === 'femenil' ? '6' : '7'} ({athleteDna?.gender === 'femenil' ? '23.0' : '24.2'} cm) •{' '}
            <strong className="text-[#d1fe17]">
              +{(physicsResult.usefulRimDiameterCm - (athleteDna?.gender === 'femenil' ? 23.0 : 24.2)).toFixed(1)} cm de margen
            </strong>
          </span>
        </div>
      </div>

      {/* ─── LIVE METRICS HUD (8 TELEMETRÍAS) ─────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Distancia al Aro</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-white font-mono">{physicsResult.distanceToRimM}</span>
            <span className="text-[10px] text-[#d1fe17] font-mono">metros</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Ángulo de Salida</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-[#d1fe17] font-mono">{physicsResult.optimalAngleDeg}°</span>
            <span className="text-[10px] text-zinc-400 font-mono">FIBA óptimo</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Apex (Cima)</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-cyan-400 font-mono">{physicsResult.apexHeightM}</span>
            <span className="text-[10px] text-zinc-400 font-mono">m</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Ángulo de Entrada</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-amber-400 font-mono">{physicsResult.entryAngleDeg}°</span>
            <span className="text-[10px] text-zinc-400 font-mono">&gt;42° ideal</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Backspin Óptimo</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-purple-400 font-mono">{physicsResult.backspinRevPerSec}</span>
            <span className="text-[10px] text-zinc-400 font-mono">rev/seg</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Velocidad Inicial</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-emerald-400 font-mono">{physicsResult.releaseSpeedMps}</span>
            <span className="text-[10px] text-zinc-400 font-mono">m/s</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Tiempo de Vuelo</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-pink-400 font-mono">{physicsResult.flightTimeSec}</span>
            <span className="text-[10px] text-zinc-400 font-mono">segundos</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shadow">
          <span className="text-[9px] font-mono text-zinc-400 uppercase block">Punto de Salida</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-black text-white font-mono">{physicsResult.releaseHeightM}</span>
            <span className="text-[10px] text-zinc-400 font-mono">m altura</span>
          </div>
        </div>
      </div>

      {/* ─── 4-PILLAR BIOMECHANICAL EXECUTION CARD ────────────────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-6 h-6 rounded-lg bg-[#d1fe17]/20 flex items-center justify-center text-[#d1fe17]">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="text-xs font-mono font-black uppercase text-white">
              Los 4 Pilares Biomecánicos de Ejecución
            </h3>
            <p className="text-[10px] text-zinc-400 font-mono">
              Instrucciones técnicas adaptadas a tu distancia ({courtCoordinate.distanceToRimM}m) y matchup
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {/* Pilar 1 */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#d1fe17]/20 text-[#d1fe17] font-bold">
                PILAR 1
              </span>
              <h4 className="text-[11px] font-mono font-bold text-zinc-200">
                Flexión de Rodillas, Base y Dip
              </h4>
            </div>
            <p className="text-[11px] text-zinc-300 leading-relaxed font-sans">
              {physicsResult.biomechanicalCues.pillar1BaseDip}
            </p>
          </div>

          {/* Pilar 2 */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-cyan-400/20 text-cyan-300 font-bold">
                PILAR 2
              </span>
              <h4 className="text-[11px] font-mono font-bold text-zinc-200">
                Set Point y Codo a 90°
              </h4>
            </div>
            <p className="text-[11px] text-zinc-300 leading-relaxed font-sans">
              {physicsResult.biomechanicalCues.pillar2ElbowSetPoint}
            </p>
          </div>

          {/* Pilar 3 */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 font-bold">
                PILAR 3
              </span>
              <h4 className="text-[11px] font-mono font-bold text-zinc-200">
                Extensión de Brazo y Parábola Ascendente
              </h4>
            </div>
            <p className="text-[11px] text-zinc-300 leading-relaxed font-sans">
              {physicsResult.biomechanicalCues.pillar3ReleaseApex}
            </p>
          </div>

          {/* Pilar 4 */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-purple-400/20 text-purple-300 font-bold">
                PILAR 4
              </span>
              <h4 className="text-[11px] font-mono font-bold text-zinc-200">
                Muñequeo ("Cuello de Ganso") y Aterrizaje
              </h4>
            </div>
            <p className="text-[11px] text-zinc-300 leading-relaxed font-sans">
              {physicsResult.biomechanicalCues.pillar4FollowThroughBalance}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
