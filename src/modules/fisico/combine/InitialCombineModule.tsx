'use client';

import React, { useState, useMemo } from 'react';
import { 
  Award, 
  Flame, 
  Target, 
  Zap, 
  TrendingUp, 
  CheckCircle2, 
  RotateCcw, 
  Save, 
  Sparkles, 
  ArrowUpRight, 
  Layers,
  Activity,
  Info
} from 'lucide-react';
import { 
  AthleteDNAAgeGroup, 
  AthleteDNAGender, 
  VerticalJumpTest, 
  Protocol55Shots 
} from '@/types/wildwolves';
import { 
  evaluateVerticalJump, 
  evaluateProtocol55Shots 
} from '@/ai/physicalEngine';

interface InitialCombineModuleProps {
  athleteId?: string;
  initialGender?: AthleteDNAGender;
  initialAgeGroup?: AthleteDNAAgeGroup;
  onSaveCombineResults?: (results: {
    jumpTest: VerticalJumpTest;
    shotTest: Protocol55Shots;
  }) => void;
}

export default function InitialCombineModule({
  athleteId = 'ww-athlete-01',
  initialGender = 'varonil',
  initialAgeGroup = '13-15',
  onSaveCombineResults
}: InitialCombineModuleProps) {
  // ─── Biotype Selectors ─────────────────────────────────────────
  const [gender, setGender] = useState<AthleteDNAGender>(initialGender);
  const [ageGroup, setAgeGroup] = useState<AthleteDNAAgeGroup>(initialAgeGroup);

  // ─── Test 1: Salto Vertical & Medidas en Cancha ───────────────
  const [standingReachCm, setStandingReachCm] = useState<number>(215);
  const [jumpReachCm, setJumpReachCm] = useState<number>(268);
  const [broadJumpCm, setBroadJumpCm] = useState<number>(210);
  const [sprint20mSec, setSprint20mSec] = useState<number>(3.35);
  const [shuttleRunSec, setShuttleRunSec] = useState<number>(31.5);

  // Presets de altura de contacto en cancha
  const COURT_TARGET_PRESETS = [
    { label: 'Red de Canasta', heightCm: 262, desc: 'Borde inferior de la red' },
    { label: 'Base de Tablero', heightCm: 275, desc: 'Estructura baja de madera/acrílico' },
    { label: 'Cuadro Inferior', heightCm: 290, desc: 'Línea inferior del rectángulo interior' },
    { label: 'Aro Oficial FIBA', heightCm: 305, desc: '3.05m reglamento oficial' },
    { label: 'Clavada / Sobre Aro', heightCm: 320, desc: '15 cm por encima del aro' }
  ];

  const verticalJumpCm = useMemo(() => {
    return Math.max(0, jumpReachCm - standingReachCm);
  }, [jumpReachCm, standingReachCm]);

  const jumpTestRecord: VerticalJumpTest = useMemo(() => {
    return {
      athleteId,
      date: new Date().toISOString().split('T')[0],
      standingReachCm,
      jumpReachCm,
      verticalJumpCm
    };
  }, [athleteId, standingReachCm, jumpReachCm, verticalJumpCm]);

  const jumpEvaluation = useMemo(() => {
    return evaluateVerticalJump(jumpTestRecord, ageGroup, gender);
  }, [jumpTestRecord, ageGroup, gender]);

  // ─── Test 2: Protocolo Oficial de 55 Tiros ─────────────────────
  const [freeThrowsMade, setFreeThrowsMade] = useState<number>(8); // out of 10
  const [midRightMade, setMidRightMade] = useState<number>(7);     // out of 10
  const [midLeftMade, setMidLeftMade] = useState<number>(6);      // out of 10

  // 25 Triples en 5 puntos (5 cada uno)
  const [threeCornerLeft, setThreeCornerLeft] = useState<number>(3); // out of 5
  const [threeWingLeft, setThreeWingLeft] = useState<number>(3);     // out of 5
  const [threeTopKey, setThreeTopKey] = useState<number>(4);       // out of 5
  const [threeWingRight, setThreeWingRight] = useState<number>(3);    // out of 5
  const [threeCornerRight, setThreeCornerRight] = useState<number>(3); // out of 5

  const totalThreeMade = useMemo(() => {
    return threeCornerLeft + threeWingLeft + threeTopKey + threeWingRight + threeCornerRight;
  }, [threeCornerLeft, threeWingLeft, threeTopKey, threeWingRight, threeCornerRight]);

  const totalMidMade = useMemo(() => {
    return midRightMade + midLeftMade;
  }, [midRightMade, midLeftMade]);

  const totalShotsMade = useMemo(() => {
    return freeThrowsMade + totalMidMade + totalThreeMade;
  }, [freeThrowsMade, totalMidMade, totalThreeMade]);

  const fgPct = useMemo(() => {
    return Number(((totalShotsMade / 55) * 100).toFixed(1));
  }, [totalShotsMade]);

  const efgPct = useMemo(() => {
    // eFG% = (Made + 0.5 * 3PMade) / TotalAttempted * 100
    return Number((((totalShotsMade + 0.5 * totalThreeMade) / 55) * 100).toFixed(1));
  }, [totalShotsMade, totalThreeMade]);

  const protocol55Record: Protocol55Shots = useMemo(() => {
    return {
      athleteId,
      date: new Date().toISOString().split('T')[0],
      freeThrows: { made: freeThrowsMade, attempted: 10 },
      midRange: { made: totalMidMade, attempted: 20 },
      threePointers: { made: totalThreeMade, attempted: 25 },
      totalMade: totalShotsMade,
      totalAttempted: 55,
      fgPct
    };
  }, [athleteId, freeThrowsMade, totalMidMade, totalThreeMade, totalShotsMade, fgPct]);

  const shootingEvaluation = useMemo(() => {
    return evaluateProtocol55Shots(protocol55Record);
  }, [protocol55Record]);

  const [savedFeedback, setSavedFeedback] = useState<boolean>(false);

  const handleSave = () => {
    if (onSaveCombineResults) {
      onSaveCombineResults({
        jumpTest: jumpTestRecord,
        shotTest: protocol55Record
      });
    }
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 3000);
  };

  return (
    <div className="w-full space-y-4">
      {/* ─── HEADER DEL COMBINE ───────────────────────────────────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-tight text-white flex items-center gap-2">
                Combine Inicial Oficial <span className="text-amber-400 text-xs font-mono">Carmen Serdán</span>
              </h2>
              <p className="text-[10px] text-zinc-400 font-mono">
                Evaluación antropométrica, salto vertical real y protocolo oficial de 55 tiros
              </p>
            </div>
          </div>
          <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 font-bold">
            STANDARD CDMX
          </span>
        </div>

        {/* SELECTOR DE DIVISIÓN Y GRUPO DE EDAD PARA TABLA PERCENTILES */}
        <div className="mt-3 pt-3 border-t border-[#27272a] grid grid-cols-2 gap-2">
          <div>
            <label className="text-[9px] font-mono text-zinc-400 block mb-1 uppercase">Rama / Género</label>
            <div className="grid grid-cols-2 gap-1 bg-[#18181b] p-0.5 rounded-xl border border-zinc-800">
              <button
                onClick={() => setGender('varonil')}
                className={`text-[10px] font-mono py-1 rounded-lg font-bold transition-all ${
                  gender === 'varonil'
                    ? 'bg-[#d1fe17] text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Varonil
              </button>
              <button
                onClick={() => setGender('femenil')}
                className={`text-[10px] font-mono py-1 rounded-lg font-bold transition-all ${
                  gender === 'femenil'
                    ? 'bg-[#d1fe17] text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Femenil
              </button>
            </div>
          </div>

          <div>
            <label className="text-[9px] font-mono text-zinc-400 block mb-1 uppercase">Categoría / Edad</label>
            <div className="grid grid-cols-3 gap-1 bg-[#18181b] p-0.5 rounded-xl border border-zinc-800">
              {(['10-12', '13-15', '16-18'] as AthleteDNAAgeGroup[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setAgeGroup(cat)}
                  className={`text-[10px] font-mono py-1 rounded-lg font-bold transition-all ${
                    ageGroup === cat
                      ? 'bg-amber-400 text-black shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ─── PRUEBA 1: SALTO REAL EN CANCHA (SVG CANASTA) ─────────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-[#d1fe17]" />
            <h3 className="text-xs font-mono font-black uppercase text-white">
              Prueba de Salto Real en Cancha (Aro, Tablero, Red)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-[#d1fe17] font-bold">
            Salto Neto: {verticalJumpCm} cm
          </span>
        </div>

        {/* DIAGRAMA SVG DE CANASTA CON NIVELES DE CONTACTO */}
        <div className="relative w-full bg-[#09090b] rounded-xl border border-zinc-800 p-2 overflow-hidden mb-3">
          <svg viewBox="0 0 320 220" className="w-full h-auto select-none">
            {/* Suelo */}
            <line x1="20" y1="200" x2="300" y2="200" stroke="#3f3f46" strokeWidth="2" />
            <text x="25" y="212" fill="#71717a" fontSize="8" fontFamily="monospace">Duela Carmen Serdán (0.00m)</text>

            {/* Poste de la canasta */}
            <line x1="240" y1="200" x2="240" y2="40" stroke="#27272a" strokeWidth="6" />
            <line x1="240" y1="60" x2="200" y2="60" stroke="#3f3f46" strokeWidth="4" />

            {/* Tablero (3.95m max a 2.90m min -> escala y=35 a y=110) */}
            <rect x="195" y="40" width="8" height="75" fill="#e4e4e7" fillOpacity="0.8" stroke="#ffffff" strokeWidth="1" />
            {/* Cuadro interior del tablero (2.90m a 3.35m) */}
            <rect x="193" y="80" width="10" height="35" fill="none" stroke="#ef4444" strokeWidth="1.5" />

            {/* Aro oficial (3.05m -> y=95) */}
            <line x1="170" y1="95" x2="195" y2="95" stroke="#f97316" strokeWidth="3" />
            <ellipse cx="170" cy="95" rx="10" ry="2" fill="none" stroke="#f97316" strokeWidth="2" />
            {/* Red (2.62m -> y=130) */}
            <polygon points="160,95 180,95 174,128 166,128" fill="#ffffff" fillOpacity="0.25" stroke="#ffffff" strokeWidth="1" strokeDasharray="2 2" />

            {/* Indicador de Altura Seleccionada (Línea Neón Horizontal) */}
            {(() => {
              // Map 200cm to y=190, 320cm to y=30
              const mapHeightToSvgY = (cm: number) => 190 - ((cm - 200) / 120) * 160;
              const touchY = mapHeightToSvgY(jumpReachCm);
              const reachY = mapHeightToSvgY(standingReachCm);

              return (
                <g>
                  {/* Línea de Alcance de Pie (Standing Reach) */}
                  <line x1="40" y1={reachY} x2="150" y2={reachY} stroke="#71717a" strokeWidth="1.2" strokeDasharray="3 3" />
                  <text x="42" y={reachY - 3} fill="#a1a1aa" fontSize="7" fontFamily="monospace">
                    Alcance de pie: {standingReachCm} cm
                  </text>

                  {/* Línea de Toque Máximo en Salto */}
                  <line x1="40" y1={touchY} x2="190" y2={touchY} stroke="#d1fe17" strokeWidth="2" />
                  <circle cx="160" cy={touchY} r="3.5" fill="#d1fe17" className="animate-pulse" />
                  <text x="42" y={touchY - 4} fill="#d1fe17" fontSize="8" fontFamily="monospace" fontWeight="bold">
                    Toque en Salto: {jumpReachCm} cm ({(jumpReachCm / 100).toFixed(2)}m)
                  </text>

                  {/* Flecha de Salto Neto */}
                  <line x1="90" y1={reachY} x2="90" y2={touchY} stroke="#f59e0b" strokeWidth="2" />
                  <text x="96" y={(reachY + touchY) / 2 + 3} fill="#f59e0b" fontSize="8" fontFamily="monospace" fontWeight="bold">
                    +{verticalJumpCm} cm
                  </text>
                </g>
              );
            })()}

            {/* Puntos de Referencia Clickables */}
            <g transform="translate(208, 0)">
              <text x="0" y="97" fill="#f97316" fontSize="7" fontFamily="monospace" fontWeight="bold">3.05m Aro Oficial</text>
              <text x="0" y="117" fill="#ef4444" fontSize="7" fontFamily="monospace">2.90m Cuadro</text>
              <text x="0" y="132" fill="#38bdf8" fontSize="7" fontFamily="monospace">2.62m Red</text>
            </g>
          </svg>
        </div>

        {/* BOTONES PRESETS DE CANCHA */}
        <div className="space-y-1.5 mb-3">
          <span className="text-[10px] font-mono text-zinc-400 block">
            Selecciona el punto más alto tocado en la canasta:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {COURT_TARGET_PRESETS.map((tgt) => (
              <button
                key={tgt.heightCm}
                onClick={() => setJumpReachCm(tgt.heightCm)}
                className={`p-2 rounded-xl border text-left transition-all ${
                  jumpReachCm === tgt.heightCm
                    ? 'bg-[#d1fe17]/20 border-[#d1fe17] text-white shadow-sm'
                    : 'bg-[#18181b] border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold">{tgt.label}</span>
                  <span className="text-[9px] font-mono text-[#d1fe17]">{tgt.heightCm}cm</span>
                </div>
                <span className="text-[8px] font-mono text-zinc-400 block mt-0.5 truncate">
                  {tgt.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* SLIDERS DE AJUSTE PRECISO */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#27272a]">
          <div>
            <div className="flex justify-between text-[11px] font-mono mb-1">
              <span className="text-zinc-400">Alcance de Pie (Standing Reach):</span>
              <span className="text-white font-bold">{standingReachCm} cm</span>
            </div>
            <input
              type="range"
              min={170}
              max={250}
              step={1}
              value={standingReachCm}
              onChange={(e) => setStandingReachCm(Number(e.target.value))}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#d1fe17]"
            />
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-mono mb-1">
              <span className="text-zinc-400">Toque Máximo en Salto:</span>
              <span className="text-[#d1fe17] font-bold">{jumpReachCm} cm ({(jumpReachCm / 100).toFixed(2)}m)</span>
            </div>
            <input
              type="range"
              min={210}
              max={335}
              step={1}
              value={jumpReachCm}
              onChange={(e) => setJumpReachCm(Number(e.target.value))}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-[#d1fe17]"
            />
          </div>
        </div>

        {/* TARJETA DE EVALUACIÓN Y PERCENTIL DE SALTO */}
        <div className="mt-3 p-3 rounded-xl bg-[#18181b] border border-zinc-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-white uppercase">
                {jumpEvaluation.classification}
              </span>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-[#d1fe17]/20 text-[#d1fe17] font-black">
                Percentil {jumpEvaluation.percentile}%
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-mono mt-1">
              {jumpEvaluation.feedback}
            </p>
          </div>
          <div className="text-right shrink-0 ml-3">
            <span className="text-2xl font-black font-mono text-[#d1fe17]">{verticalJumpCm}</span>
            <span className="text-[9px] font-mono text-zinc-400 block">cm salto</span>
          </div>
        </div>

        {/* PRUEBAS COMPLEMENTARIAS: LONGITUD Y VELOCIDAD */}
        <div className="mt-3 pt-3 border-t border-[#27272a] grid grid-cols-3 gap-2">
          <div className="p-2 rounded-xl bg-[#18181b] border border-zinc-800">
            <span className="text-[8px] font-mono text-zinc-400 uppercase block">Salto Longitud</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <input
                type="number"
                value={broadJumpCm}
                onChange={(e) => setBroadJumpCm(Number(e.target.value))}
                className="w-14 bg-transparent text-white font-mono font-bold text-sm focus:outline-none"
              />
              <span className="text-[9px] font-mono text-[#d1fe17]">cm</span>
            </div>
          </div>

          <div className="p-2 rounded-xl bg-[#18181b] border border-zinc-800">
            <span className="text-[8px] font-mono text-zinc-400 uppercase block">Sprint 20m</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <input
                type="number"
                step="0.05"
                value={sprint20mSec}
                onChange={(e) => setSprint20mSec(Number(e.target.value))}
                className="w-14 bg-transparent text-white font-mono font-bold text-sm focus:outline-none"
              />
              <span className="text-[9px] font-mono text-cyan-400">seg</span>
            </div>
          </div>

          <div className="p-2 rounded-xl bg-[#18181b] border border-zinc-800">
            <span className="text-[8px] font-mono text-zinc-400 uppercase block">Shuttle Run</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <input
                type="number"
                step="0.5"
                value={shuttleRunSec}
                onChange={(e) => setShuttleRunSec(Number(e.target.value))}
                className="w-14 bg-transparent text-white font-mono font-bold text-sm focus:outline-none"
              />
              <span className="text-[9px] font-mono text-amber-400">seg</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── PRUEBA 2: PROTOCOLO OFICIAL DE 55 TIROS ───────────────── */}
      <div className="p-3.5 rounded-2xl bg-[#121215] border border-[#27272a] shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="text-xs font-mono font-black uppercase text-white">
                Protocolo Oficial de 55 Tiros
              </h3>
              <p className="text-[9px] text-zinc-400 font-mono">
                10 TL + 20 Media (10 Der, 10 Izq) + 25 Triples en 5 Puntos
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-sm font-black font-mono text-amber-400">
              {totalShotsMade} / 55
            </span>
            <span className="text-[9px] font-mono text-zinc-400 block">
              TC: {fgPct}% | eFG: {efgPct}%
            </span>
          </div>
        </div>

        {/* MATRIZ DE REGISTRO RÁPIDO */}
        <div className="space-y-2 mt-3">
          {/* Fila 1: Tiros Libres (10) */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono font-bold text-white block">
                1. Tiros Libres (TL)
              </span>
              <span className="text-[9px] font-mono text-zinc-400">Línea de 4.57m • 10 lanzamientos</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFreeThrowsMade(Math.max(0, freeThrowsMade - 1))}
                className="w-7 h-7 rounded-lg bg-zinc-800 text-white font-bold hover:bg-zinc-700"
              >
                -
              </button>
              <span className="text-sm font-mono font-black text-[#d1fe17] w-8 text-center">
                {freeThrowsMade} <span className="text-[10px] text-zinc-400 font-normal">/10</span>
              </span>
              <button
                onClick={() => setFreeThrowsMade(Math.min(10, freeThrowsMade + 1))}
                className="w-7 h-7 rounded-lg bg-zinc-800 text-white font-bold hover:bg-zinc-700"
              >
                +
              </button>
            </div>
          </div>

          {/* Fila 2: Media Distancia Ala Derecha (10) */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono font-bold text-white block">
                2. Media Distancia Ala Derecha
              </span>
              <span className="text-[9px] font-mono text-zinc-400">Codo y 45° derecha • 10 lanzamientos</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMidRightMade(Math.max(0, midRightMade - 1))}
                className="w-7 h-7 rounded-lg bg-zinc-800 text-white font-bold hover:bg-zinc-700"
              >
                -
              </button>
              <span className="text-sm font-mono font-black text-cyan-400 w-8 text-center">
                {midRightMade} <span className="text-[10px] text-zinc-400 font-normal">/10</span>
              </span>
              <button
                onClick={() => setMidRightMade(Math.min(10, midRightMade + 1))}
                className="w-7 h-7 rounded-lg bg-zinc-800 text-white font-bold hover:bg-zinc-700"
              >
                +
              </button>
            </div>
          </div>

          {/* Fila 3: Media Distancia Ala Izquierda (10) */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono font-bold text-white block">
                3. Media Distancia Ala Izquierda
              </span>
              <span className="text-[9px] font-mono text-zinc-400">Codo y 45° izquierda • 10 lanzamientos</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMidLeftMade(Math.max(0, midLeftMade - 1))}
                className="w-7 h-7 rounded-lg bg-zinc-800 text-white font-bold hover:bg-zinc-700"
              >
                -
              </button>
              <span className="text-sm font-mono font-black text-cyan-400 w-8 text-center">
                {midLeftMade} <span className="text-[10px] text-zinc-400 font-normal">/10</span>
              </span>
              <button
                onClick={() => setMidLeftMade(Math.min(10, midLeftMade + 1))}
                className="w-7 h-7 rounded-lg bg-zinc-800 text-white font-bold hover:bg-zinc-700"
              >
                +
              </button>
            </div>
          </div>

          {/* Fila 4: 25 Triples Oficiales en 5 Puntos */}
          <div className="p-2.5 rounded-xl bg-[#18181b] border border-zinc-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-white block">
                4. 25 Triples en 5 Puntos (5 por estación)
              </span>
              <span className="text-xs font-mono font-black text-amber-400">
                {totalThreeMade} / 25 Encestados
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1 text-center">
              {[
                { label: 'Esq Izq', val: threeCornerLeft, set: setThreeCornerLeft },
                { label: '45° Izq', val: threeWingLeft, set: setThreeWingLeft },
                { label: 'Frontal', val: threeTopKey, set: setThreeTopKey },
                { label: '45° Der', val: threeWingRight, set: setThreeWingRight },
                { label: 'Esq Der', val: threeCornerRight, set: setThreeCornerRight }
              ].map((spot, i) => (
                <div key={i} className="p-1 rounded-lg bg-[#09090b] border border-zinc-800">
                  <span className="text-[8px] font-mono text-zinc-400 block truncate">{spot.label}</span>
                  <div className="flex items-center justify-center gap-1 my-1">
                    <button
                      onClick={() => spot.set(Math.max(0, spot.val - 1))}
                      className="w-5 h-5 rounded bg-zinc-800 text-white text-xs hover:bg-zinc-700"
                    >
                      -
                    </button>
                    <span className="text-xs font-mono font-black text-amber-300 w-3 text-center">
                      {spot.val}
                    </span>
                    <button
                      onClick={() => spot.set(Math.min(5, spot.val + 1))}
                      className="w-5 h-5 rounded bg-zinc-800 text-white text-xs hover:bg-zinc-700"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[7px] font-mono text-zinc-400">/ 5</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RESULTADO Y FEEDBACK DEL COACH */}
        <div className="mt-3 p-3 rounded-xl bg-[#18181b] border border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-black text-white uppercase">
              {shootingEvaluation.rating}
            </span>
            <span className="text-[10px] font-mono font-bold text-amber-400">
              eFG: {efgPct}%
            </span>
          </div>
          <p className="text-[10px] text-zinc-300 font-mono mt-1">
            {shootingEvaluation.summary}
          </p>
          <div className="mt-2 space-y-1">
            {shootingEvaluation.coachingTips.map((tip, idx) => (
              <div key={idx} className="flex items-start gap-1.5 text-[10px] text-zinc-400">
                <Sparkles className="w-3 h-3 text-[#d1fe17] shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* BOTÓN DE GUARDADO OFICIAL */}
        <div className="mt-3 flex items-center justify-between">
          <button
            onClick={handleSave}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#d1fe17] text-black font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#d1fe17]/20 hover:bg-[#c0ea13] transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Resultados del Combine</span>
          </button>
        </div>

        {savedFeedback && (
          <div className="mt-2 p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>¡Resultados guardados exitosamente en la base de datos de Deportivo Carmen Serdán!</span>
          </div>
        )}
      </div>
    </div>
  );
}
