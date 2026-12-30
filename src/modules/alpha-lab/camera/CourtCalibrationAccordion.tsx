'use client';

import React, { useState, useEffect } from 'react';
import { 
  SlidersHorizontal, 
  ChevronDown, 
  ChevronUp, 
  Target, 
  Zap, 
  BatteryCharging, 
  Volume2, 
  VolumeX,
  Crosshair,
  Compass,
  BookmarkCheck,
  RotateCcw
} from 'lucide-react';
import { Court4Points, RimCalibration } from '@/ai/vision/types';

interface CourtCalibrationAccordionProps {
  rimCalibration: RimCalibration;
  onRimChange: (newRim: RimCalibration) => void;
  courtPoints: Court4Points;
  onCourtPointsChange: (newPoints: Court4Points) => void;
  targetFps: number;
  onTargetFpsChange: (fps: number) => void;
  isBatterySaver: boolean;
  onBatterySaverToggle: (enabled: boolean) => void;
  voiceEnabled: boolean;
  onVoiceToggle: (enabled: boolean) => void;
  calibrationAccuracyPct: number;
  onRecenterRim?: () => void;
}

export const CourtCalibrationAccordion: React.FC<CourtCalibrationAccordionProps> = ({
  rimCalibration,
  onRimChange,
  courtPoints,
  onCourtPointsChange,
  targetFps,
  onTargetFpsChange,
  isBatterySaver,
  onBatterySaverToggle,
  voiceEnabled,
  onVoiceToggle,
  calibrationAccuracyPct,
  onRecenterRim,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'rim' | 'court' | 'presets' | 'inference'>('rim');
  const [savedProfiles, setSavedProfiles] = useState<string[]>(['Cancha 1 Carmen Serdán', 'Cancha 2 Techada']);
  const [activeProfileName, setActiveProfileName] = useState('Cancha 1 Carmen Serdán');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  // Load saved profiles from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('wild_wolves_court_profiles');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSavedProfiles(parsed.map((p: any) => p.name));
          }
        }
      } catch (e) {}
    }
  }, []);

  // Quick Angle Presets
  const applyPreset = (preset: 'frontal' | 'right45' | 'left45') => {
    if (preset === 'frontal') {
      onRimChange({ ...rimCalibration, x: 50, y: 22, radius: 7 });
      onCourtPointsChange({
        topLeft: { x: 0.28, y: 0.42 },
        topRight: { x: 0.72, y: 0.42 },
        bottomLeft: { x: 0.10, y: 0.88 },
        bottomRight: { x: 0.90, y: 0.88 },
      });
    } else if (preset === 'right45') {
      // Phone positioned to the right side of the court
      onRimChange({ ...rimCalibration, x: 42, y: 24, radius: 6.5 });
      onCourtPointsChange({
        topLeft: { x: 0.22, y: 0.38 },
        topRight: { x: 0.64, y: 0.44 },
        bottomLeft: { x: 0.05, y: 0.82 },
        bottomRight: { x: 0.82, y: 0.92 },
      });
    } else if (preset === 'left45') {
      // Phone positioned to the left side of the court
      onRimChange({ ...rimCalibration, x: 58, y: 24, radius: 6.5 });
      onCourtPointsChange({
        topLeft: { x: 0.36, y: 0.44 },
        topRight: { x: 0.78, y: 0.38 },
        bottomLeft: { x: 0.18, y: 0.92 },
        bottomRight: { x: 0.95, y: 0.82 },
      });
    }
  };

  const saveCurrentProfile = () => {
    if (typeof window !== 'undefined') {
      try {
        const currentData = {
          name: activeProfileName,
          rim: rimCalibration,
          court: courtPoints,
          timestamp: Date.now(),
        };
        const existing = JSON.parse(localStorage.getItem('wild_wolves_court_profiles') || '[]');
        const filtered = existing.filter((p: any) => p.name !== activeProfileName);
        filtered.push(currentData);
        localStorage.setItem('wild_wolves_court_profiles', JSON.stringify(filtered));
        setSaveSuccessMsg(true);
        setTimeout(() => setSaveSuccessMsg(false), 2000);
      } catch (e) {}
    }
  };

  const loadSavedProfile = (name: string) => {
    setActiveProfileName(name);
    if (typeof window !== 'undefined') {
      try {
        const existing = JSON.parse(localStorage.getItem('wild_wolves_court_profiles') || '[]');
        const found = existing.find((p: any) => p.name === name);
        if (found) {
          if (found.rim) onRimChange(found.rim);
          if (found.court) onCourtPointsChange(found.court);
        }
      } catch (e) {}
    }
  };

  return (
    <div className="bg-[#121215] border border-[#27272a] rounded-2xl overflow-hidden shadow-xl mt-3 select-none w-full">
      {/* Accordion Header - strictly BELOW camera viewport */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3.5 flex items-center justify-between text-left hover:bg-[#18181d] transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wide text-white truncate">
                Calibración de Aro & Duela
              </span>
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#d1fe17]/20 text-[#d1fe17] border border-[#d1fe17]/30 shrink-0">
                Precisión IA: {calibrationAccuracyPct}%
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 font-mono truncate block">
              Aro interactivo, homografía 14 zonas, perfiles y lupa de precisión
            </span>
          </div>
        </div>
        <div className="text-zinc-400 shrink-0">
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-3.5 border-t border-[#27272a] bg-[#09090b] space-y-3.5">
          {/* Sub-tabs inside accordion */}
          <div className="flex items-center gap-1.5 border-b border-[#27272a] pb-2.5 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveSubTab('rim')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 shrink-0 ${
                activeSubTab === 'rim'
                  ? 'bg-[#d1fe17] text-black shadow-sm'
                  : 'bg-[#18181b] text-zinc-400 hover:text-white'
              }`}
            >
              <Target className="w-3 h-3" /> Caja del Aro
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('court')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 shrink-0 ${
                activeSubTab === 'court'
                  ? 'bg-[#d1fe17] text-black shadow-sm'
                  : 'bg-[#18181b] text-zinc-400 hover:text-white'
              }`}
            >
              <Crosshair className="w-3 h-3" /> Homografía Duela
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('presets')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 shrink-0 ${
                activeSubTab === 'presets'
                  ? 'bg-[#d1fe17] text-black shadow-sm'
                  : 'bg-[#18181b] text-zinc-400 hover:text-white'
              }`}
            >
              <Compass className="w-3 h-3" /> Ángulos & Canchas
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('inference')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition flex items-center gap-1 shrink-0 ${
                activeSubTab === 'inference'
                  ? 'bg-[#d1fe17] text-black shadow-sm'
                  : 'bg-[#18181b] text-zinc-400 hover:text-white'
              }`}
            >
              <Zap className="w-3 h-3" /> Rendimiento & Voz
            </button>
          </div>

          {/* TAB 1: CALIBRACIÓN DEL ARO */}
          {activeSubTab === 'rim' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1 border-b border-[#27272a]">
                <span className="text-[10px] font-mono text-zinc-400">
                  Arrastra el aro en pantalla o ajusta con precisión fina:
                </span>
                {onRecenterRim && (
                  <button
                    type="button"
                    onClick={onRecenterRim}
                    className="px-2 py-0.5 rounded bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-[#d1fe17] text-[10px] font-mono font-bold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Re-Centrar Aro</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-[#121215] p-2.5 rounded-xl border border-[#27272a]">
                  <div className="flex justify-between text-[11px] font-mono text-zinc-300 mb-1">
                    <span>Posición X del Aro:</span>
                    <span className="text-[#d1fe17] font-bold">{rimCalibration.x}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="80"
                    value={rimCalibration.x}
                    onChange={(e) => onRimChange({ ...rimCalibration, x: Number(e.target.value) })}
                    className="w-full accent-[#d1fe17]"
                  />
                </div>
                <div className="bg-[#121215] p-2.5 rounded-xl border border-[#27272a]">
                  <div className="flex justify-between text-[11px] font-mono text-zinc-300 mb-1">
                    <span>Altura Y del Aro:</span>
                    <span className="text-[#d1fe17] font-bold">{rimCalibration.y}%</span>
                  </div>
                  <input
                    type="range"
                    min="8"
                    max="50"
                    value={rimCalibration.y}
                    onChange={(e) => onRimChange({ ...rimCalibration, y: Number(e.target.value) })}
                    className="w-full accent-[#d1fe17]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-[#121215] p-2.5 rounded-xl border border-[#27272a]">
                  <div className="flex justify-between text-[11px] font-mono text-zinc-300 mb-1">
                    <span>Radio del Aro:</span>
                    <span className="text-[#d1fe17] font-bold">{rimCalibration.radius}%</span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="14"
                    value={rimCalibration.radius}
                    onChange={(e) => onRimChange({ ...rimCalibration, radius: Number(e.target.value) })}
                    className="w-full accent-[#d1fe17]"
                  />
                </div>
                <div className="bg-[#121215] p-2.5 rounded-xl border border-[#27272a]">
                  <div className="flex justify-between text-[11px] font-mono text-zinc-300 mb-1">
                    <span>Sensibilidad Detección:</span>
                    <span className="text-amber-400 font-bold">{rimCalibration.confidenceThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min="0.45"
                    max="0.85"
                    step="0.02"
                    value={rimCalibration.confidenceThreshold}
                    onChange={(e) => onRimChange({ ...rimCalibration, confidenceThreshold: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOMOGRAFÍA DE DUELA */}
          {activeSubTab === 'court' && (
            <div className="space-y-3">
              <p className="text-[10px] text-zinc-400 font-mono">
                Ajusta las 4 anclas visuales de la duela para clasificar automáticamente tiros libres, media distancia y triples de 5 puntos.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#121215] p-2 rounded-xl border border-[#27272a] text-[10px] font-mono space-y-1">
                  <span className="text-zinc-300 font-bold block">Tiro Libre Izq (X, Y)</span>
                  <div className="flex gap-1.5 items-center">
                    <span className="text-zinc-500">X:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.topLeft.x}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        topLeft: { ...courtPoints.topLeft, x: parseFloat(e.target.value) || 0.28 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                    <span className="text-zinc-500">Y:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.topLeft.y}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        topLeft: { ...courtPoints.topLeft, y: parseFloat(e.target.value) || 0.42 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                  </div>
                </div>

                <div className="bg-[#121215] p-2 rounded-xl border border-[#27272a] text-[10px] font-mono space-y-1">
                  <span className="text-zinc-300 font-bold block">Tiro Libre Der (X, Y)</span>
                  <div className="flex gap-1.5 items-center">
                    <span className="text-zinc-500">X:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.topRight.x}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        topRight: { ...courtPoints.topRight, x: parseFloat(e.target.value) || 0.72 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                    <span className="text-zinc-500">Y:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.topRight.y}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        topRight: { ...courtPoints.topRight, y: parseFloat(e.target.value) || 0.42 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                  </div>
                </div>

                <div className="bg-[#121215] p-2 rounded-xl border border-[#27272a] text-[10px] font-mono space-y-1">
                  <span className="text-zinc-300 font-bold block">Fondo Izq (X, Y)</span>
                  <div className="flex gap-1.5 items-center">
                    <span className="text-zinc-500">X:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.bottomLeft.x}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        bottomLeft: { ...courtPoints.bottomLeft, x: parseFloat(e.target.value) || 0.10 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                    <span className="text-zinc-500">Y:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.bottomLeft.y}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        bottomLeft: { ...courtPoints.bottomLeft, y: parseFloat(e.target.value) || 0.88 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                  </div>
                </div>

                <div className="bg-[#121215] p-2 rounded-xl border border-[#27272a] text-[10px] font-mono space-y-1">
                  <span className="text-zinc-300 font-bold block">Fondo Der (X, Y)</span>
                  <div className="flex gap-1.5 items-center">
                    <span className="text-zinc-500">X:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.bottomRight.x}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        bottomRight: { ...courtPoints.bottomRight, x: parseFloat(e.target.value) || 0.90 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                    <span className="text-zinc-500">Y:</span>
                    <input
                      type="number"
                      step="0.02"
                      value={courtPoints.bottomRight.y}
                      onChange={(e) => onCourtPointsChange({
                        ...courtPoints,
                        bottomRight: { ...courtPoints.bottomRight, y: parseFloat(e.target.value) || 0.88 }
                      })}
                      className="w-16 bg-[#09090b] border border-[#27272a] px-1 py-0.5 rounded text-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRESETS DE ÁNGULO & PERFILES GUARDADOS */}
          {activeSubTab === 'presets' && (
            <div className="space-y-3">
              <div>
                <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase block mb-1.5">
                  Presets Rápidos de Ángulo (1 Tap):
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset('frontal')}
                    className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-center text-zinc-300 hover:text-white transition"
                  >
                    <span className="text-xs font-bold block">Frontal</span>
                    <span className="text-[9px] font-mono text-zinc-500">Alineado al centro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('right45')}
                    className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-center text-zinc-300 hover:text-white transition"
                  >
                    <span className="text-xs font-bold block">45° Derecha</span>
                    <span className="text-[9px] font-mono text-zinc-500">Desde ala derecha</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('left45')}
                    className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-[#27272a] text-center text-zinc-300 hover:text-white transition"
                  >
                    <span className="text-xs font-bold block">45° Izquierda</span>
                    <span className="text-[9px] font-mono text-zinc-500">Desde ala izquierda</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-[#27272a]">
                <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase block mb-1.5">
                  Canchas Guardadas (Coach Ricardo):
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={activeProfileName}
                    onChange={(e) => loadSavedProfile(e.target.value)}
                    className="flex-1 bg-[#121215] border border-[#27272a] rounded-xl px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#d1fe17]"
                  >
                    {savedProfiles.map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={saveCurrentProfile}
                    className="px-3 py-1.5 rounded-xl bg-[#d1fe17] text-black text-xs font-bold flex items-center gap-1 shrink-0"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>{saveSuccessMsg ? '¡Guardada!' : 'Guardar'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: RENDIMIENTO & VOZ */}
          {activeSubTab === 'inference' && (
            <div className="space-y-3">
              <div className="bg-[#121215] p-3 rounded-xl border border-[#27272a] space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-zinc-300">Gobernador de Rendimiento IA:</span>
                  <span className="text-[#d1fe17] font-bold">{targetFps} FPS</span>
                </div>
                <input
                  type="range"
                  min="12"
                  max="24"
                  value={targetFps}
                  onChange={(e) => onTargetFpsChange(Number(e.target.value))}
                  className="w-full accent-[#d1fe17]"
                />
                <span className="text-[9px] text-zinc-500 font-mono block">
                  Regula automáticamente la temperatura del CPU en Snapdragon 680 (Honor X8).
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onBatterySaverToggle(!isBatterySaver)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                    isBatterySaver
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#121215] border-[#27272a] text-zinc-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <BatteryCharging className="w-4 h-4 text-amber-400" />
                    <div className="text-left">
                      <span className="text-[11px] font-bold block">Ahorro Térmico</span>
                      <span className="text-[9px] font-mono">12 FPS Máximo</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${isBatterySaver ? 'text-amber-400' : 'text-zinc-600'}`}>
                    {isBatterySaver ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onVoiceToggle(!voiceEnabled)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                    voiceEnabled
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-[#121215] border-[#27272a] text-zinc-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {voiceEnabled ? (
                      <Volume2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-zinc-500" />
                    )}
                    <div className="text-left">
                      <span className="text-[11px] font-bold block">Voz es-MX</span>
                      <span className="text-[9px] font-mono">Web Speech API</span>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-bold ${voiceEnabled ? 'text-emerald-400' : 'text-zinc-600'}`}>
                    {voiceEnabled ? 'ACTIVA' : 'MUTE'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
