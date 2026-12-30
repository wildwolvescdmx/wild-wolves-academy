'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Minus, 
  Shield, 
  Sword, 
  Eye, 
  Sparkles, 
  PenTool, 
  Trash2, 
  Save, 
  ChevronRight, 
  Layers,
  Flame,
  Volume2
} from 'lucide-react';
import { TacticalPlay, PlayStep } from '../../types/wildwolves';
import { OFFICIAL_WILD_WOLVES_PLAYBOOK } from '../../data/playbookData';
import { courtVoice } from '../../utils/courtVoice';

export default function PizarraTacticalModule() {
  const [selectedPlay, setSelectedPlay] = useState<TacticalPlay>(OFFICIAL_WILD_WOLVES_PLAYBOOK[0]);
  const [playTypeFilter, setPlayTypeFilter] = useState<'ofensiva' | 'defensiva'>('ofensiva');
  const [courtMode, setCourtMode] = useState<'half' | 'full'>('half');
  
  // Posiciones dinámicas de jugadores ofensivos (1-5) y defensivos (X1-X5) en % (0-100)
  const [offensePositions, setOffensePositions] = useState<Record<number, { x: number; y: number }>>(selectedPlay.initialOffense);
  const [defensePositions, setDefensePositions] = useState<Record<number, { x: number; y: number }>>(selectedPlay.initialDefense);
  
  // Animación / Reproductor táctico
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Modo Dibujo Pizarra (Pases, Cortes, Pantallas)
  const [drawMode, setDrawMode] = useState<'none' | 'pass' | 'cut' | 'dribble' | 'screen'>('none');
  const [drawnPaths, setDrawnPaths] = useState<{ type: string; points: { x: number; y: number }[] }[]>([]);
  const [activeDrawing, setActiveDrawing] = useState<{ x: number; y: number }[]>([]);
  const isDraggingDrawing = useRef<boolean>(false);

  // Scrimmage Scoreboard
  const [homeScore, setHomeScore] = useState<number>(24);
  const [awayScore, setAwayScore] = useState<number>(21);
  const [homeFouls, setHomeFouls] = useState<number>(2);
  const [awayFouls, setAwayFouls] = useState<number>(3);
  const [timeoutsHome, setTimeoutsHome] = useState<number>(2);
  const [timeoutsAway, setTimeoutsAway] = useState<number>(1);
  const [quarter, setQuarter] = useState<number>(2);

  // Arrastre interactivo de tokens
  const [draggingToken, setDraggingToken] = useState<{ type: 'offense' | 'defense'; id: number } | null>(null);
  const courtRef = useRef<HTMLDivElement | null>(null);

  // Cargar jugada al cambiar de selección
  useEffect(() => {
    setIsPlaying(false);
    setCurrentStepIndex(0);
    setOffensePositions(selectedPlay.initialOffense);
    setDefensePositions(selectedPlay.initialDefense);
    setDrawnPaths([]);
    if (selectedPlay.id === 'def_press_1211' || selectedPlay.id === 'off_transition') {
      setCourtMode('full');
    } else {
      setCourtMode('half');
    }
  }, [selectedPlay]);

  // Reproducción paso a paso animada
  useEffect(() => {
    if (!isPlaying) {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
      return;
    }

    animationTimerRef.current = setInterval(() => {
      setCurrentStepIndex((prev) => {
        const nextStep = prev + 1;
        if (nextStep >= selectedPlay.steps.length) {
          setIsPlaying(false);
          return 0; // Regresar al inicio
        }
        const stepData = selectedPlay.steps[nextStep];
        setOffensePositions(stepData.offensivePositions);
        setDefensePositions(stepData.defensivePositions);
        return nextStep;
      });
    }, 2800);

    return () => {
      if (animationTimerRef.current) clearInterval(animationTimerRef.current);
    };
  }, [isPlaying, selectedPlay]);

  // Cambiar a paso manual
  const handleSelectStep = (idx: number) => {
    setIsPlaying(false);
    setCurrentStepIndex(idx);
    if (idx === -1) {
      setOffensePositions(selectedPlay.initialOffense);
      setDefensePositions(selectedPlay.initialDefense);
    } else {
      const step = selectedPlay.steps[idx];
      if (step) {
        setOffensePositions(step.offensivePositions);
        setDefensePositions(step.defensivePositions);
      }
    }
  };

  // Manejador de touch / mouse para mover tokens en la cancha
  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!draggingToken || !courtRef.current) return;
    const rect = courtRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = Math.max(5, Math.min(95, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(5, Math.min(95, ((clientY - rect.top) / rect.height) * 100));

    if (draggingToken.type === 'offense') {
      setOffensePositions(prev => ({ ...prev, [draggingToken.id]: { x, y } }));
    } else {
      setDefensePositions(prev => ({ ...prev, [draggingToken.id]: { x, y } }));
    }
  };

  const handlePointerUp = () => {
    setDraggingToken(null);
    if (drawMode !== 'none' && isDraggingDrawing.current && activeDrawing.length > 1) {
      setDrawnPaths(prev => [...prev, { type: drawMode, points: activeDrawing }]);
      setActiveDrawing([]);
    }
    isDraggingDrawing.current = false;
  };

  // Filtrar catálogo de jugadas oficiales
  const filteredPlays = OFFICIAL_WILD_WOLVES_PLAYBOOK.filter(p => p.type === playTypeFilter);

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* 1. MARCADOR RÁPIDO DE SCRIMMAGE (PICADITO EN DUELA) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]/60">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono uppercase text-zinc-400 tracking-wider font-bold">
              Marcador Rápido Scrimmage Duela
            </span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#09090b] px-2 py-0.5 rounded-lg border border-[#27272a]">
            <span className="text-[10px] font-mono text-zinc-400 font-bold">CUARTO:</span>
            <button 
              onClick={() => setQuarter(q => (q % 4) + 1)}
              className="text-xs font-black text-[#d1fe17] hover:underline"
            >
              Q{quarter}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Lado Lobos (Home) */}
          <div className="bg-[#09090b] border border-[#d1fe17]/30 p-2.5 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#d1fe17] uppercase tracking-wide">
                🐺 Lobos Carmen Serdán
              </span>
              <span className="text-[9px] font-mono text-zinc-500">Faltas: {homeFouls}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-3xl font-black font-mono text-white tabular-nums">
                {homeScore}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setHomeScore(s => s + 1);
                    courtVoice.playMakeChime();
                  }}
                  className="px-2 py-1 rounded bg-[#18181b] hover:bg-[#d1fe17] hover:text-black text-xs font-bold font-mono transition border border-[#27272a]"
                >
                  +1
                </button>
                <button
                  onClick={() => {
                    setHomeScore(s => s + 2);
                    courtVoice.playMakeChime();
                  }}
                  className="px-2 py-1 rounded bg-[#18181b] hover:bg-[#d1fe17] hover:text-black text-xs font-bold font-mono transition border border-[#27272a]"
                >
                  +2
                </button>
                <button
                  onClick={() => {
                    setHomeScore(s => s + 3);
                    courtVoice.playMakeChime();
                  }}
                  className="px-2 py-1 rounded bg-[#d1fe17]/20 text-[#d1fe17] hover:bg-[#d1fe17] hover:text-black text-xs font-bold font-mono transition border border-[#d1fe17]/40"
                >
                  +3
                </button>
              </div>
            </div>
          </div>

          {/* Lado Visitante (Away) */}
          <div className="bg-[#09090b] border border-rose-500/30 p-2.5 rounded-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-rose-400 uppercase tracking-wide">
                🛡️ Rival de Duela
              </span>
              <span className="text-[9px] font-mono text-zinc-500">Faltas: {awayFouls}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-3xl font-black font-mono text-white tabular-nums">
                {awayScore}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setAwayScore(s => s + 1)}
                  className="px-2 py-1 rounded bg-[#18181b] hover:bg-rose-500 hover:text-white text-xs font-bold font-mono transition border border-[#27272a]"
                >
                  +1
                </button>
                <button
                  onClick={() => setAwayScore(s => s + 2)}
                  className="px-2 py-1 rounded bg-[#18181b] hover:bg-rose-500 hover:text-white text-xs font-bold font-mono transition border border-[#27272a]"
                >
                  +2
                </button>
                <button
                  onClick={() => setAwayScore(s => s + 3)}
                  className="px-2 py-1 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white text-xs font-bold font-mono transition border border-rose-500/40"
                >
                  +3
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SELECTOR DE JUGADAS DEL PLAYBOOK OFICIAL */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#d1fe17]" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Playbook Táctico Carmen Serdán
            </h3>
          </div>
          <div className="flex rounded-xl bg-[#09090b] p-0.5 border border-[#27272a]">
            <button
              onClick={() => {
                setPlayTypeFilter('ofensiva');
                const firstOff = OFFICIAL_WILD_WOLVES_PLAYBOOK.find(p => p.type === 'ofensiva');
                if (firstOff) setSelectedPlay(firstOff);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                playTypeFilter === 'ofensiva'
                  ? 'bg-[#d1fe17] text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Sword className="w-3 h-3" /> Ofensivas
            </button>
            <button
              onClick={() => {
                setPlayTypeFilter('defensiva');
                const firstDef = OFFICIAL_WILD_WOLVES_PLAYBOOK.find(p => p.type === 'defensiva');
                if (firstDef) setSelectedPlay(firstDef);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                playTypeFilter === 'defensiva'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Shield className="w-3 h-3" /> Defensivas
            </button>
          </div>
        </div>

        {/* Carrusel de Píldoras de Jugadas */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {filteredPlays.map((play) => (
            <button
              key={play.id}
              onClick={() => setSelectedPlay(play)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap border shrink-0 ${
                selectedPlay.id === play.id
                  ? 'bg-[#1e1e24] text-white border-[#d1fe17] shadow-[0_0_10px_rgba(209,254,23,0.2)]'
                  : 'bg-[#09090b] text-zinc-400 border-[#27272a] hover:text-zinc-200'
              }`}
            >
              {play.name}
            </button>
          ))}
        </div>

        {/* Resumen táctico de la jugada seleccionada */}
        <div className="mt-2.5 p-2.5 bg-[#09090b] rounded-xl border border-[#27272a]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-white">{selectedPlay.name}</span>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-[#18181b] text-zinc-400 border border-[#27272a]">
              {selectedPlay.category}
            </span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
            {selectedPlay.description}
          </p>

          {/* Claves de Ejecución */}
          <div className="mt-2 space-y-1">
            {selectedPlay.keyPoints.map((point, i) => (
              <div key={i} className="flex items-start gap-1.5 text-[9px] text-zinc-300 font-mono">
                <span className="text-[#d1fe17] font-bold">•</span>
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. PIZARRA TÁCTICA INTERACTIVA (SVG HALF-COURT + TOKENS ARRASTRABLES) */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-2xl relative">
        {/* Controles Superiores de la Pizarra */}
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#27272a]">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                const next = !isPlaying;
                setIsPlaying(next);
                if (next) {
                  courtVoice.playMakeChime();
                  courtVoice.speak(`Ejecutando ${selectedPlay.name}`);
                }
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition shadow-lg ${
                isPlaying
                  ? 'bg-amber-400 text-black shadow-amber-400/20'
                  : 'bg-[#d1fe17] text-black shadow-lime-400/20 hover:brightness-110'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-black" />}
              <span>{isPlaying ? 'Pausar' : 'Reproducir Jugada'}</span>
            </button>

            <button
              onClick={() => handleSelectStep(-1)}
              className="p-1.5 rounded-xl bg-[#09090b] text-zinc-400 hover:text-white border border-[#27272a] transition"
              title="Reiniciar posiciones iniciales"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Pasos de la Jugada */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleSelectStep(-1)}
              className={`w-6 h-6 rounded-lg text-[10px] font-mono font-bold flex items-center justify-center border transition ${
                currentStepIndex === -1
                  ? 'bg-[#d1fe17] text-black border-[#d1fe17]'
                  : 'bg-[#09090b] text-zinc-400 border-[#27272a]'
              }`}
            >
              0
            </button>
            {selectedPlay.steps.map((st, i) => (
              <button
                key={i}
                onClick={() => handleSelectStep(i)}
                className={`w-6 h-6 rounded-lg text-[10px] font-mono font-bold flex items-center justify-center border transition ${
                  currentStepIndex === i
                    ? 'bg-[#d1fe17] text-black border-[#d1fe17]'
                    : 'bg-[#09090b] text-zinc-400 border-[#27272a]'
                }`}
              >
                {st.stepNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Explicación del Paso Activo */}
        {selectedPlay.steps[currentStepIndex] && (
          <div className="mb-2 p-2 bg-[#09090b]/80 border border-[#d1fe17]/20 rounded-xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#d1fe17]/20 text-[#d1fe17] font-bold shrink-0">
                PASO {selectedPlay.steps[currentStepIndex].stepNumber}
              </span>
              <span className="text-[10px] text-zinc-300 leading-tight">
                {selectedPlay.steps[currentStepIndex].description}
              </span>
            </div>
            {/* Segmented Full Court / Half Court Toggle */}
            <div className="flex items-center bg-[#18181b] border border-[#27272a] rounded-lg p-0.5 shrink-0">
              <button
                onClick={() => setCourtMode('half')}
                className={`px-2 py-0.5 text-[9px] font-bold rounded transition ${
                  courtMode === 'half'
                    ? 'bg-[#d1fe17] text-black shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Media Duela
              </button>
              <button
                onClick={() => setCourtMode('full')}
                className={`px-2 py-0.5 text-[9px] font-bold rounded transition ${
                  courtMode === 'full'
                    ? 'bg-[#d1fe17] text-black shadow-xs'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Cancha Completa
              </button>
            </div>
          </div>
        )}

        {/* CANCHA SVG MEDIA / COMPLETA INTERACTIVA */}
        <div
          ref={courtRef}
          onMouseMove={handleTouchMove}
          onTouchMove={handleTouchMove}
          onMouseUp={handlePointerUp}
          onTouchEnd={handlePointerUp}
          className={`relative w-full ${courtMode === 'full' ? 'aspect-[2/1]' : 'aspect-[4/3]'} bg-[#0c0d10] border-2 border-[#27272a] rounded-xl overflow-hidden cursor-crosshair touch-none transition-all duration-300`}
        >
          {/* Cancha Pintada SVG */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* Línea perimetral */}
            <rect x="2" y="2" width="96" height="96" fill="none" stroke="#27272a" strokeWidth="1" />
            
            {courtMode === 'half' ? (
              <>
                {/* Pintura / Llave Media Duela */}
                <rect x="36" y="2" width="28" height="42" fill="#18181d" fillOpacity="0.4" stroke="#3f3f46" strokeWidth="1" />
                
                {/* Círculo de Tiro Libre */}
                <circle cx="50" cy="44" r="14" fill="none" stroke="#3f3f46" strokeWidth="1" strokeDasharray="2 2" />
                
                {/* Aro y Tablero */}
                <line x1="44" y1="8" x2="56" y2="8" stroke="#ef4444" strokeWidth="1.5" />
                <circle cx="50" cy="13" r="3.5" fill="none" stroke="#f97316" strokeWidth="1.2" />
                <line x1="50" y1="8" x2="50" y2="9.5" stroke="#f97316" strokeWidth="1" />
                
                {/* Semicírculo de no-carga */}
                <path d="M 44 13 A 6 6 0 0 0 56 13" fill="none" stroke="#3f3f46" strokeWidth="1" />

                {/* Línea de Tres Puntos (Arco FIBA) */}
                <path
                  d="M 12 2 L 12 22 A 38 38 0 0 0 88 22 L 88 2"
                  fill="none"
                  stroke="#d1fe17"
                  strokeWidth="1.2"
                  strokeOpacity="0.7"
                />
              </>
            ) : (
              <>
                {/* CANCHA COMPLETA (FULL COURT) */}
                {/* Línea Media Cancha & Círculo Central */}
                <line x1="2" y1="50" x2="98" y2="50" stroke="#3f3f46" strokeWidth="1" />
                <circle cx="50" cy="50" r="10" fill="none" stroke="#3f3f46" strokeWidth="1" />

                {/* Tablero y Llave Superior */}
                <rect x="38" y="2" width="24" height="22" fill="#18181d" fillOpacity="0.4" stroke="#3f3f46" strokeWidth="1" />
                <circle cx="50" cy="24" r="8" fill="none" stroke="#3f3f46" strokeWidth="1" strokeDasharray="2 2" />
                <line x1="44" y1="5" x2="56" y2="5" stroke="#ef4444" strokeWidth="1.5" />
                <circle cx="50" cy="9" r="2.5" fill="none" stroke="#f97316" strokeWidth="1" />
                <path d="M 18 2 L 18 12 A 32 32 0 0 0 82 12 L 82 2" fill="none" stroke="#d1fe17" strokeWidth="1" strokeOpacity="0.6" />

                {/* Tablero y Llave Inferior */}
                <rect x="38" y="76" width="24" height="22" fill="#18181d" fillOpacity="0.4" stroke="#3f3f46" strokeWidth="1" />
                <circle cx="50" cy="76" r="8" fill="none" stroke="#3f3f46" strokeWidth="1" strokeDasharray="2 2" />
                <line x1="44" y1="95" x2="56" y2="95" stroke="#ef4444" strokeWidth="1.5" />
                <circle cx="50" cy="91" r="2.5" fill="none" stroke="#f97316" strokeWidth="1" />
                <path d="M 18 98 L 18 88 A 32 32 0 0 1 82 88 L 82 98" fill="none" stroke="#d1fe17" strokeWidth="1" strokeOpacity="0.6" />
              </>
            )}

            {/* Líneas tácticas trazadas */}
            {drawnPaths.map((p, idx) => (
              <polyline
                key={idx}
                points={p.points.map(pt => `${pt.x},${pt.y}`).join(' ')}
                fill="none"
                stroke={p.type === 'pass' ? '#38bdf8' : p.type === 'cut' ? '#d1fe17' : '#f59e0b'}
                strokeWidth="1.5"
                strokeDasharray={p.type === 'pass' ? '3 3' : 'none'}
              />
            ))}
          </svg>

          {/* TOKENS OFENSIVOS (1 al 5) - Electric Lime */}
          {Object.entries(offensePositions).map(([idStr, pos]) => {
            const num = parseInt(idStr, 10);
            const isBall = selectedPlay.steps[currentStepIndex]?.ballHolderNumber === num;

            return (
              <div
                key={`off-${num}`}
                onMouseDown={() => setDraggingToken({ type: 'offense', id: num })}
                onTouchStart={() => setDraggingToken({ type: 'offense', id: num })}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className={`absolute w-7 h-7 rounded-full bg-[#d1fe17] text-black font-black font-mono text-xs flex items-center justify-center shadow-[0_0_12px_rgba(209,254,23,0.7)] cursor-grab active:cursor-grabbing transition-transform duration-300 z-20 ${
                  isBall ? 'ring-2 ring-white ring-offset-2 ring-offset-black scale-110' : ''
                }`}
              >
                {num}
                {isBall && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-orange-500 border border-white" />
                )}
              </div>
            );
          })}

          {/* TOKENS DEFENSIVOS (X1 al X5) - Crimson */}
          {Object.entries(defensePositions).map(([idStr, pos]) => {
            const num = parseInt(idStr, 10);

            return (
              <div
                key={`def-${num}`}
                onMouseDown={() => setDraggingToken({ type: 'defense', id: num })}
                onTouchStart={() => setDraggingToken({ type: 'defense', id: num })}
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute w-7 h-7 rounded-full bg-rose-600 text-white font-black font-mono text-xs flex items-center justify-center shadow-[0_0_12px_rgba(239,68,68,0.7)] cursor-grab active:cursor-grabbing transition-transform duration-300 z-10"
              >
                X{num}
              </div>
            );
          })}
        </div>

        {/* LEYENDA Y HERRAMIENTAS */}
        <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#d1fe17]" />
              <strong className="text-white">1–5:</strong> Ataque
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              <strong className="text-white">X1–X5:</strong> Defensa
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-orange-500" />
              <strong className="text-white">Balón</strong>
            </span>
          </div>

          <span className="text-[9px] text-zinc-500 italic">
            Arrastra cualquier jugador para ajustar en vivo
          </span>
        </div>
      </div>
    </div>
  );
}
