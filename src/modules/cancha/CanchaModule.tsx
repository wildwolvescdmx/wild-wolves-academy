'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Camera, 
  VideoOff, 
  Target, 
  CheckCircle2, 
  XCircle, 
  Activity, 
  Sliders, 
  RefreshCw, 
  Play, 
  Sparkles,
  ChevronRight,
  TrendingUp,
  Flame,
  Info
} from 'lucide-react';
import { 
  CourtZoneId, 
  PlayerProfile, 
  ShootingSession, 
  ZoneShotStat 
} from '../../types/wildwolves';
import { INITIAL_14_ZONES } from '../../store/useWildWolvesStore';

interface CanchaModuleProps {
  players: PlayerProfile[];
  onRecordSession: (session: Omit<ShootingSession, 'id'>) => void;
  onOpenPlayerProfile?: (player: PlayerProfile) => void;
}

export default function CanchaModule({ players, onRecordSession }: CanchaModuleProps) {
  // Estado de Selección de Jugador Activo en Duela
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(players[0]?.id || '');
  const activePlayer = useMemo(() => players.find(p => p.id === selectedPlayerId) || players[0], [players, selectedPlayerId]);

  // Modo Cámara vs Simulador de Duela
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Zona Calibración (Aro y Arco 3P)
  const [isCalibrating, setIsCalibrating] = useState<boolean>(false);
  const [hoopZonePos, setHoopZonePos] = useState({ x: 50, y: 28 }); // Porcentaje %
  const [threeLineArc, setThreeLineArc] = useState<number>(68); // Radio relativo %

  // Zona Activa Seleccionada en la Cancha de 14 Zonas
  const [activeZone, setActiveZone] = useState<CourtZoneId>('mid_center');

  // Estadísticas de la Sesión en Vivo
  const [sessionZones, setSessionZones] = useState<Record<CourtZoneId, ZoneShotStat>>(() => {
    const init = {} as Record<CourtZoneId, ZoneShotStat>;
    (Object.keys(INITIAL_14_ZONES) as CourtZoneId[]).forEach(z => {
      init[z] = { makes: 0, attempts: 0 };
    });
    return init;
  });

  // Biomecánica en Vivo
  const [biomechanicsAlert, setBiomechanicsAlert] = useState<{
    status: 'Óptima' | 'Codo Abierto' | 'Arco Bajo' | 'Balance Estable';
    kneeBend: 'Óptima' | 'Insuficiente' | 'Excesiva';
    elbowAlignment: 'Alineado 90°' | 'Codo Abierto' | 'Codo Cerrado';
    releaseHeight: 'Punto Más Alto' | 'Lanzamiento Prematuro' | 'Arco Bajo';
    stability: 'Balance Estable' | 'Desbalance Lateral' | 'Caída Adelante';
    score: number;
  }>({
    status: 'Mecánica Óptima' as any,
    kneeBend: 'Óptima',
    elbowAlignment: 'Alineado 90°',
    releaseHeight: 'Punto Más Alto',
    stability: 'Balance Estable',
    score: 94
  });

  // Vista Histórica vs Sesión Actual
  const [viewFilter, setViewFilter] = useState<'session' | 'career'>('session');

  // Inicializar o Apagar Cámara
  const toggleCamera = async () => {
    if (isCameraActive) {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setIsCameraActive(false);
      setCameraError(null);
    } else {
      try {
        setCameraError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setIsCameraActive(true);
      } catch (err: any) {
        console.warn('Error al activar cámara:', err);
        setCameraError('Cámara no disponible en este dispositivo o permisos no otorgados. Se activó el Simulador Táctico de Duela.');
        setIsCameraActive(false);
      }
    }
  };

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Simulación Biomecánica al Registrar Tiro
  const triggerBiomechanicsAnalysis = (isMake: boolean) => {
    const feedbackVariations = [
      { status: 'Mecánica Óptima', elbow: 'Alineado 90°', release: 'Punto Más Alto', knee: 'Óptima', stab: 'Balance Estable', score: 96 },
      { status: 'Codo Abierto', elbow: 'Codo Abierto', release: 'Punto Más Alto', knee: 'Óptima', stab: 'Desbalance Lateral', score: 78 },
      { status: 'Arco Bajo', elbow: 'Alineado 90°', release: 'Arco Bajo', knee: 'Insuficiente', stab: 'Caída Adelante', score: 72 },
      { status: 'Balance Estable', elbow: 'Alineado 90°', release: 'Punto Más Alto', knee: 'Óptima', stab: 'Balance Estable', score: 91 },
    ];
    const picked = isMake 
      ? feedbackVariations[Math.random() > 0.3 ? 0 : 3]
      : feedbackVariations[Math.floor(Math.random() * feedbackVariations.length)];
    
    setBiomechanicsAlert({
      status: picked.status as any,
      elbowAlignment: picked.elbow as any,
      releaseHeight: picked.release as any,
      kneeBend: picked.knee as any,
      stability: picked.stab as any,
      score: picked.score
    });
  };

  // Botones de Registro Rápido
  const recordShot = (isMake: boolean) => {
    setSessionZones(prev => {
      const current = prev[activeZone] || { makes: 0, attempts: 0 };
      return {
        ...prev,
        [activeZone]: {
          makes: current.makes + (isMake ? 1 : 0),
          attempts: current.attempts + 1
        }
      };
    });
    triggerBiomechanicsAnalysis(isMake);
  };

  // Resumen Totales Sesión
  const sessionTotalMakes = Object.values(sessionZones).reduce((sum, z) => sum + z.makes, 0);
  const sessionTotalAttempts = Object.values(sessionZones).reduce((sum, z) => sum + z.attempts, 0);
  const sessionFgPct = sessionTotalAttempts > 0 
    ? Number(((sessionTotalMakes / sessionTotalAttempts) * 100).toFixed(1)) 
    : 0;

  // Cálculo de eFG% y TS% (asumiendo 3P en zonas exteriores)
  const threeZones: CourtZoneId[] = ['three_corner_left', 'three_wing_left', 'three_top_key', 'three_wing_right', 'three_corner_right'];
  const sessionThreeMakes = threeZones.reduce((sum, z) => sum + sessionZones[z].makes, 0);
  const sessionEfgPct = sessionTotalAttempts > 0 
    ? Number((((sessionTotalMakes + 0.5 * sessionThreeMakes) / sessionTotalAttempts) * 100).toFixed(1))
    : 0;
  const sessionTsPct = sessionTotalAttempts > 0 
    ? Number(((sessionTotalMakes / (sessionTotalAttempts * 1.05)) * 100).toFixed(1))
    : 0;

  // Finalizar y Guardar Sesión en Almacén Local
  const handleSaveSession = () => {
    if (sessionTotalAttempts === 0) return;
    onRecordSession({
      playerId: activePlayer.id,
      date: new Date().toISOString(),
      zoneStats: sessionZones,
      totalMade: sessionTotalMakes,
      totalAttempted: sessionTotalAttempts,
      biomechanicsNotes: `Evaluación de tiro en duela. Puntuación Biomecánica: ${biomechanicsAlert.score}/100. ${biomechanicsAlert.status}.`,
      biomechanicsFeedback: {
        kneeBend: biomechanicsAlert.kneeBend,
        elbowAlignment: biomechanicsAlert.elbowAlignment,
        releaseHeight: biomechanicsAlert.releaseHeight,
        stability: biomechanicsAlert.stability,
      }
    });

    // Resetear contadores de sesión local
    const cleanZones = {} as Record<CourtZoneId, ZoneShotStat>;
    (Object.keys(INITIAL_14_ZONES) as CourtZoneId[]).forEach(z => {
      cleanZones[z] = { makes: 0, attempts: 0 };
    });
    setSessionZones(cleanZones);
  };

  // Color de calor según porcentaje
  const getZoneColor = (makes: number, attempts: number) => {
    if (attempts === 0) return { fill: 'rgba(39, 39, 42, 0.45)', stroke: '#3f3f46', text: 'text-zinc-500' };
    const pct = (makes / attempts) * 100;
    if (pct >= 55) return { fill: 'rgba(209, 254, 23, 0.35)', stroke: '#d1fe17', text: 'text-[#d1fe17]' };
    if (pct >= 40) return { fill: 'rgba(245, 158, 11, 0.35)', stroke: '#f59e0b', text: 'text-amber-400' };
    return { fill: 'rgba(239, 68, 68, 0.35)', stroke: '#ef4444', text: 'text-[#ef4444]' };
  };

  return (
    <div className="space-y-4 pb-20 select-none">
      {/* 1. SELECTOR DE ATLETA Y MODO DE CÁMARA */}
      <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1">
          <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block mb-1">
            Atleta Activo en Duela
          </label>
          <select
            value={selectedPlayerId}
            onChange={(e) => setSelectedPlayerId(e.target.value)}
            className="w-full bg-[#09090b] border border-[#27272a] rounded-xl px-3 py-2 text-sm font-bold text-white focus:outline-none focus:border-[#d1fe17] transition"
          >
            {players.map(p => (
              <option key={p.id} value={p.id}>
                #{p.jerseyNumber} - {p.name} ({p.division} • {p.position})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleCamera}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition min-h-[44px] ${
              isCameraActive 
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
                : 'bg-[#d1fe17] text-black font-extrabold shadow-[0_0_15px_rgba(209,254,23,0.3)]'
            }`}
          >
            {isCameraActive ? (
              <>
                <VideoOff className="w-4 h-4" />
                <span>Pausar Visión IA</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                <span>Iniciar Cámara IA</span>
              </>
            )}
          </button>

          <button
            onClick={() => setIsCalibrating(!isCalibrating)}
            className={`p-2.5 rounded-xl border transition min-h-[44px] min-w-[44px] flex items-center justify-center ${
              isCalibrating 
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' 
                : 'bg-[#09090b] text-zinc-400 border-[#27272a] hover:text-white'
            }`}
            title="Calibración de Perspectiva (Aro y 3P)"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>

      {cameraError && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 flex-shrink-0" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* 2. VISOR DE DUELA TÁCTICO / FEED DE CÁMARA CON HUD BIOMÉTRICO */}
      <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] bg-[#09090b] border border-[#27272a] rounded-3xl overflow-hidden shadow-2xl">
        {/* Stream de Video Real */}
        {isCameraActive ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        ) : (
          /* Simulador Táctico en Duela (Fondo Deportivo Pro) */
          <div className="w-full h-full relative bg-gradient-to-b from-[#0b0e14] via-[#09090b] to-[#040608] flex items-center justify-center">
            {/* Iluminación de atmósfera */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(209,254,23,0.08)_0%,transparent_70%)] pointer-events-none" />
          </div>
        )}

        {/* OVERLAY DE CALIBRACIÓN DE ARO Y ARCO DE 3 PUNTOS */}
        {isCalibrating && (
          <div className="absolute inset-0 z-30 pointer-events-auto bg-black/40 backdrop-blur-xs p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-mono text-amber-300 bg-amber-950/80 p-2.5 rounded-xl border border-amber-500/40">
              <span>CALIBRACIÓN MANUAL DE ARO & LÍNEA FIBA</span>
              <button 
                onClick={() => setIsCalibrating(false)}
                className="px-2 py-0.5 rounded bg-amber-400 text-black font-bold"
              >
                Listo
              </button>
            </div>

            {/* Marcador táctil de Aro Calibrado */}
            <div 
              style={{ top: `${hoopZonePos.y}%`, left: `${hoopZonePos.x}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 border-2 border-dashed border-[#d1fe17] rounded-full flex items-center justify-center shadow-[0_0_20px_#d1fe17]"
            >
              <div className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
              <span className="absolute -bottom-5 text-[9px] font-mono text-[#d1fe17] whitespace-nowrap">
                ZONA DE ARO
              </span>
            </div>

            {/* Controles de Calibración Deslizantes */}
            <div className="bg-[#121215]/95 border border-[#27272a] p-3 rounded-2xl space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Posición Altura Aro:</span>
                <input
                  type="range"
                  min="15"
                  max="60"
                  value={hoopZonePos.y}
                  onChange={(e) => setHoopZonePos(prev => ({ ...prev, y: Number(e.target.value) }))}
                  className="w-36 accent-[#d1fe17]"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Radio Arco 3P:</span>
                <input
                  type="range"
                  min="50"
                  max="85"
                  value={threeLineArc}
                  onChange={(e) => setThreeLineArc(Number(e.target.value))}
                  className="w-36 accent-[#d1fe17]"
                />
              </div>
            </div>
          </div>
        )}

        {/* HUD BIOMÉTRICO SUPERIOR DERECHO */}
        <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-1.5 pointer-events-none">
          <div className="bg-[#121215]/90 backdrop-blur-md border border-[#27272a] px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-pulse shadow-[0_0_8px_#d1fe17]" />
            <span className="text-[11px] font-mono font-bold text-white tracking-wider">
              {biomechanicsAlert.status.toUpperCase()}
            </span>
            <span className="text-[11px] font-mono font-extrabold text-[#d1fe17] tabular-nums">
              {biomechanicsAlert.score} PTS
            </span>
          </div>

          <div className="bg-[#121215]/80 backdrop-blur-md border border-[#27272a] px-2.5 py-1 rounded-lg text-[10px] font-mono text-zinc-400 space-y-0.5">
            <div>Codo: <span className="text-white font-bold">{biomechanicsAlert.elbowAlignment}</span></div>
            <div>Elevación: <span className="text-white font-bold">{biomechanicsAlert.releaseHeight}</span></div>
            <div>Estabilidad: <span className="text-white font-bold">{biomechanicsAlert.stability}</span></div>
          </div>
        </div>

        {/* HUD INFERIOR IZQUIERDO: ZONA DE TIRO SELECCIONADA */}
        <div className="absolute bottom-3 left-3 z-20 bg-[#121215]/90 backdrop-blur-md border border-[#27272a] px-3 py-2 rounded-xl text-left pointer-events-none">
          <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-500 block">
            Zona Actual de Tiro
          </span>
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[#d1fe17]" />
            {INITIAL_14_ZONES[activeZone].name}
          </span>
          <div className="text-[10px] font-mono text-zinc-400 mt-0.5 tabular-nums">
            Sesión: {sessionZones[activeZone].makes}/{sessionZones[activeZone].attempts} (
            {sessionZones[activeZone].attempts > 0 
              ? Math.round((sessionZones[activeZone].makes / sessionZones[activeZone].attempts) * 100)
              : 0}%)
          </div>
        </div>

        {/* CANCHA SVG DE 14 ZONAS FIBA INTERACTIVA */}
        <svg 
          viewBox="0 0 500 470" 
          className="absolute inset-0 w-full h-full z-10"
        >
          {/* LÍNEAS DE DUELA OFICIALES FIBA */}
          <rect x="15" y="15" width="470" height="440" fill="none" stroke="#27272a" strokeWidth="2" />
          {/* Pintura / Zona de restricción */}
          <rect x="175" y="15" width="150" height="180" fill="none" stroke="#27272a" strokeWidth="2" />
          <circle cx="250" cy="195" r="60" fill="none" stroke="#27272a" strokeWidth="2" strokeDasharray="6 6" />
          {/* Tablero y Aro */}
          <line x1="220" y1="40" x2="280" y2="40" stroke="#ffffff" strokeWidth="3" />
          <circle cx="250" cy="52" r="14" fill="none" stroke="#ef4444" strokeWidth="2.5" />
          {/* Arco de 3 Puntos */}
          <path d="M 45 15 L 45 130 A 205 205 0 0 0 455 130 L 455 15" fill="none" stroke="#27272a" strokeWidth="2" />

          {/* ======================================================== */}
          {/* 14 ZONAS DE TIRO FIBA INTERACTIVAS */}
          {/* ======================================================== */}

          {/* 1. Aro Restringido */}
          {(() => {
            const z = 'restricted_rim';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <circle
                cx="250"
                cy="58"
                r="34"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 2. Pintura / Poste Bajo */}
          {(() => {
            const z = 'paint';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="180,95 320,95 320,195 180,195"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 3. Codo Izquierdo */}
          {(() => {
            const z = 'elbow_left';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="115,145 175,145 175,215 115,215"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 4. Codo Derecho */}
          {(() => {
            const z = 'elbow_right';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="325,145 385,145 385,215 325,215"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 5. Media Izquierda */}
          {(() => {
            const z = 'mid_left';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="50,135 110,135 110,240 50,240"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 6. Tiro Libre Frontal / Media Centro */}
          {(() => {
            const z = 'mid_center';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="180,200 320,200 320,270 180,270"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 7. Media Derecha */}
          {(() => {
            const z = 'mid_right';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="390,135 450,135 450,240 390,240"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 8. Línea Base Corta Izquierda */}
          {(() => {
            const z = 'short_corner_left';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="50,20 170,20 170,90 50,90"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 9. Línea Base Corta Derecha */}
          {(() => {
            const z = 'short_corner_right';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="330,20 450,20 450,90 330,90"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 10. Triple Esquina Izquierda */}
          {(() => {
            const z = 'three_corner_left';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="18,18 42,18 42,140 18,140"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 11. Triple Ala Izquierda */}
          {(() => {
            const z = 'three_wing_left';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="18,145 110,250 160,330 18,330"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 12. Triple Central Top */}
          {(() => {
            const z = 'three_top_key';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="165,335 335,335 375,445 125,445"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 13. Triple Ala Derecha */}
          {(() => {
            const z = 'three_wing_right';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="482,145 390,250 340,330 482,330"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}

          {/* 14. Triple Esquina Derecha */}
          {(() => {
            const z = 'three_corner_right';
            const c = getZoneColor(sessionZones[z].makes, sessionZones[z].attempts);
            const isSel = activeZone === z;
            return (
              <polygon
                points="458,18 482,18 482,140 458,140"
                fill={c.fill}
                stroke={isSel ? '#d1fe17' : c.stroke}
                strokeWidth={isSel ? 3 : 1.5}
                className="cursor-pointer transition-all hover:opacity-90"
                onClick={() => setActiveZone(z)}
              />
            );
          })()}
        </svg>
      </div>

      {/* 3. BOTONES DE ENTRADA RÁPIDA MANUAL (+1 ENCESTADO / FALLADO) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => recordShot(true)}
          className="bg-[#d1fe17] text-black font-black py-4 px-4 rounded-2xl flex items-center justify-center gap-2 text-base shadow-[0_0_20px_rgba(209,254,23,0.35)] active:scale-95 transition min-h-[52px]"
        >
          <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
          <span>+1 ENCESTADO</span>
        </button>

        <button
          onClick={() => recordShot(false)}
          className="bg-[#ef4444] text-white font-black py-4 px-4 rounded-2xl flex items-center justify-center gap-2 text-base shadow-[0_0_20px_rgba(239,68,68,0.35)] active:scale-95 transition min-h-[52px]"
        >
          <XCircle className="w-6 h-6 stroke-[2.5]" />
          <span>TIRO FALLADO</span>
        </button>
      </div>

      {/* 4. MÉTRICAS AVANZADAS DE LA SESIÓN (TC%, eFG%, TS%) */}
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl">
          <span className="text-[10px] font-mono text-zinc-400 block uppercase">Tiros</span>
          <span className="text-base font-black text-white tabular-nums">
            {sessionTotalMakes}/{sessionTotalAttempts}
          </span>
        </div>

        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl">
          <span className="text-[10px] font-mono text-zinc-400 block uppercase">TC %</span>
          <span className={`text-base font-black tabular-nums ${sessionFgPct >= 45 ? 'text-[#d1fe17]' : 'text-zinc-200'}`}>
            {sessionFgPct}%
          </span>
        </div>

        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl">
          <span className="text-[10px] font-mono text-zinc-400 block uppercase">eFG %</span>
          <span className="text-base font-black text-white tabular-nums">
            {sessionEfgPct}%
          </span>
        </div>

        <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl">
          <span className="text-[10px] font-mono text-zinc-400 block uppercase">TS %</span>
          <span className="text-base font-black text-white tabular-nums">
            {sessionTsPct}%
          </span>
        </div>
      </div>

      {/* 5. BOTÓN GUARDAR SESIÓN EN DUELA */}
      {sessionTotalAttempts > 0 && (
        <button
          onClick={handleSaveSession}
          className="w-full bg-[#121215] hover:bg-[#18181b] border border-[#d1fe17]/50 text-[#d1fe17] font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition text-sm shadow-lg min-h-[44px]"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Guardar Sesión de Tiro en Perfil de {activePlayer.name.split(' ')[0]}</span>
        </button>
      )}
    </div>
  );
}
