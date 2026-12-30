'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { 
  Camera, 
  VideoOff, 
  Target, 
  CheckCircle2, 
  XCircle, 
  Activity, 
  Sliders, 
  RefreshCw, 
  Sparkles, 
  Lock, 
  Zap, 
  ShieldCheck, 
  Flame, 
  Award, 
  ChevronRight,
  TrendingUp,
  Crosshair,
  BarChart3,
  Dumbbell,
  Brain,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  History,
  FileCheck
} from 'lucide-react';
import { useSubscriptionTier } from '@/hooks/useSubscriptionTier';
import { useWildWolvesStore, SEED_DRILLS } from '../../store/useWildWolvesStore';
import { CourtZoneId, DrillRoutine, ShootingSession } from '../../types/wildwolves';
import { courtVoice } from '../../utils/courtVoice';
import { alphaCoachEngine, AthleteWeaknessDiagnostic } from '../../ai/alphaCoachEngine';
import IdolBenchmarkTab from './idol-benchmark/IdolBenchmarkTab';
import { AlphaCameraStudio } from './camera';

export default function AlphaLabProModule() {
  const { isPro, setMode } = useSubscriptionTier();
  const store = useWildWolvesStore();

  // Pestañas horizontales internas (4 módulos PRO)
  const [activeTab, setActiveTab] = useState<'camara' | 'biomecanica' | 'analitica' | 'plan_adaptativo' | 'idolo'>('camara');

  // Estado del Atleta Evaluado
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(store.players[0]?.id || '');
  const activePlayer = useMemo(() => store.players.find(p => p.id === selectedPlayerId) || store.players[0], [store.players, selectedPlayerId]);

  // Estado de Cámara y CV
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [freeTrialUsed, setFreeTrialUsed] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameId = useRef<number | null>(null);

  // Auto-Calibración de Precisión IA
  const [calibrationStats, setCalibrationStats] = useState(() => alphaCoachEngine.getCalibrationAccuracy());

  // Homografía y Calibración de Cancha
  const [isCalibratingOpen, setIsCalibratingOpen] = useState(false);
  const [hoopPos, setHoopPos] = useState({ x: 50, y: 22 });
  const [activeZoneName, setActiveZoneName] = useState('Línea de Tiro Libre');
  const [activeZoneId, setActiveZoneId] = useState<CourtZoneId>('paint');

  // Detección de Tirador (Zero-player idle state)
  const [hasShooter, setHasShooter] = useState(false);
  const [jointMetrics, setJointMetrics] = useState({
    score: 0,
    kneeAngle: 0,
    elbowAngle: 0,
    releaseHeight: 'Standby',
    status: 'Buscando atleta en duela...'
  });

  // Conteo de Tiros
  const [makesCount, setMakesCount] = useState(12);
  const [missesCount, setMissesCount] = useState(5);
  const [shotStreak, setShotStreak] = useState(3);
  const [lastShotFeedback, setLastShotFeedback] = useState<{ type: 'make' | 'miss'; text: string } | null>(null);

  // Diagnóstico Inteligente Cerrado ("Cerebro Alpha")
  const [diagnostic, setDiagnostic] = useState<AthleteWeaknessDiagnostic | null>(null);

  // Cargar diagnóstico del atleta activo
  useEffect(() => {
    if (activePlayer) {
      const diag = alphaCoachEngine.analyzeAthleteRootCause(activePlayer, SEED_DRILLS);
      setDiagnostic(diag);
    }
  }, [activePlayer]);

  // Inicializar o Apagar Cámara
  const toggleCamera = async () => {
    if (!isPro && freeTrialUsed) {
      return; // Bloqueado por Paywall
    }

    if (isCameraActive) {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(t => t.stop());
        videoRef.current.srcObject = null;
      }
      if (animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
      setIsCameraActive(false);
      setHasShooter(false);
      setJointMetrics({
        score: 0,
        kneeAngle: 0,
        elbowAngle: 0,
        releaseHeight: 'Standby',
        status: 'Cámara apagada'
      });
      return;
    }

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
      if (!isPro) {
        setFreeTrialUsed(true);
      }
    } catch (err: any) {
      console.warn('Error al activar cámara:', err);
      setCameraError('Cámara no disponible o permisos bloqueados en este dispositivo.');
      setIsCameraActive(false);
    }
  };

  // Registro de Tiro con Auto-Calibración y Registro en Memoria
  const handleRegisterShot = (isMake: boolean, wasManualOverride = false) => {
    if (isMake) {
      setMakesCount(m => m + 1);
      setShotStreak(s => s + 1);
      courtVoice.playMakeChime();
      if (voiceEnabled) courtVoice.speak(`¡Enceste! Canasta en ${activeZoneName}`);
      setLastShotFeedback({ type: 'make', text: `+1 ENCESTADO • ${activeZoneName.toUpperCase()}` });
    } else {
      setMissesCount(m => m + 1);
      setShotStreak(0);
      courtVoice.playMissThump();
      if (voiceEnabled) courtVoice.speak('Tiro fallado.');
      setLastShotFeedback({ type: 'miss', text: `TIRO FALLADO • ${activeZoneName.toUpperCase()}` });
    }

    // Auto-Calibración adaptativa si el coach usó botón manual de corrección
    if (wasManualOverride) {
      const updatedCal = alphaCoachEngine.recordManualOverride(isMake, !isMake);
      setCalibrationStats(alphaCoachEngine.getCalibrationAccuracy());
    }

    // Registrar en Memory Graph del Atleta
    if (activePlayer) {
      alphaCoachEngine.logShot({
        athleteId: activePlayer.id,
        zoneId: activeZoneId,
        zoneName: activeZoneName,
        isThree: activeZoneId.startsWith('three'),
        isMake,
        biomechanicsScore: jointMetrics.score || 85,
        kneeAngle: jointMetrics.kneeAngle || 118,
        elbowAngle: jointMetrics.elbowAngle || 92,
        releaseHeightRatio: 72,
        wasAiDetected: !wasManualOverride,
        wasOverridden: wasManualOverride
      });

      // Actualizar diagnóstico
      const newDiag = alphaCoachEngine.analyzeAthleteRootCause(activePlayer, SEED_DRILLS);
      setDiagnostic(newDiag);
    }

    setTimeout(() => {
      setLastShotFeedback(null);
    }, 2000);
  };

  const totalShots = makesCount + missesCount;
  const liveFgPct = totalShots > 0 ? Math.round((makesCount / totalShots) * 100) : 0;

  return (
    <div className="space-y-3.5 pb-20 select-none w-full max-w-full overflow-x-hidden font-sans">
      {/* 1. HEADER ALPHA LAB PRO CON BADGE GOLD & SWITCHER DEMO */}
      <div className="bg-gradient-to-r from-[#18181b] via-[#1b1c14] to-[#18181b] border border-[#d1fe17]/40 rounded-2xl p-3.5 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-[#d1fe17] flex items-center justify-center text-black font-black text-sm shadow-lg shrink-0">
              ⚡
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-xs font-black text-white tracking-wide uppercase truncate">
                  ALPHA LAB <span className="text-[#d1fe17]">PRO</span>
                </h2>
                <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400/20 to-[#d1fe17]/20 text-[#d1fe17] border border-[#d1fe17]/40 shrink-0">
                  {isPro ? 'PRO DESBLOQUEADO' : 'PRUEBA FREE'}
                </span>
              </div>
              <p className="text-[9px] text-zinc-400 font-mono truncate">
                Cerebro Alpha • Visión IA + Biomecánica + Auto-Calibración
              </p>
            </div>
          </div>

          {/* Precisión de Calibración en Vivo */}
          <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0 bg-[#09090b] px-2.5 py-1 rounded-xl border border-[#27272a]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-pulse" />
              <span className="text-[8px] font-mono text-zinc-400 uppercase">Precisión IA:</span>
            </div>
            <span className="text-xs font-mono font-black text-[#d1fe17] tabular-nums">
              {calibrationStats.accuracyPct}%
            </span>
          </div>
        </div>

        {/* SELECTOR DE ATLETA EN ALPHA LAB */}
        <div className="mt-3 pt-2.5 border-t border-[#27272a]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-[10px] font-mono uppercase text-zinc-400 font-bold shrink-0">
            Atleta Evaluado:
          </span>
          <select
            value={selectedPlayerId}
            onChange={(e) => setSelectedPlayerId(e.target.value)}
            className="w-full sm:flex-1 bg-[#09090b] border border-[#27272a] rounded-xl px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#d1fe17] truncate"
          >
            {store.players.map(p => (
              <option key={p.id} value={p.id}>
                #{p.jerseyNumber} - {p.name} ({p.division})
              </option>
            ))}
          </select>
        </div>

        {/* SUB-TABS NAVEGACIÓN HORIZONTAL */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none border-t border-[#27272a]/60 pt-2.5">
          <button
            onClick={() => setActiveTab('camara')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'camara'
                ? 'bg-[#d1fe17] text-black shadow-md'
                : 'bg-[#121215] text-zinc-400 hover:text-white border border-[#27272a]'
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> Cámara IA
          </button>
          <button
            onClick={() => setActiveTab('biomecanica')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'biomecanica'
                ? 'bg-[#d1fe17] text-black shadow-md'
                : 'bg-[#121215] text-zinc-400 hover:text-white border border-[#27272a]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Biomecánica 33 Pts
          </button>
          <button
            onClick={() => setActiveTab('analitica')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'analitica'
                ? 'bg-[#d1fe17] text-black shadow-md'
                : 'bg-[#121215] text-zinc-400 hover:text-white border border-[#27272a]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Analítica & Radar Pro
          </button>
          <button
            onClick={() => setActiveTab('plan_adaptativo')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'plan_adaptativo'
                ? 'bg-[#d1fe17] text-black shadow-md'
                : 'bg-[#121215] text-zinc-400 hover:text-white border border-[#27272a]'
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-amber-400" /> Plan Adaptativo IA
          </button>
          <button
            onClick={() => setActiveTab('idolo')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
              activeTab === 'idolo'
                ? 'bg-[#d1fe17] text-black shadow-md'
                : 'bg-[#121215] text-zinc-400 hover:text-white border border-[#27272a]'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-purple-400" /> Ídolos NBA
          </button>
        </div>
      </div>

      {/* FREEMIUM PAYWALL CARD (SI NO ES PRO Y YA USÓ LA PRUEBA FREE) */}
      {!isPro && freeTrialUsed && (
        <div className="bg-gradient-to-br from-amber-950/40 via-[#18181b] to-zinc-950 border border-amber-500/50 rounded-2xl p-4 shadow-2xl relative">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono text-amber-400 font-bold tracking-wider uppercase">
                Prueba Gratuita Finalizada
              </span>
              <h3 className="text-sm font-black text-white mt-0.5">
                Desbloquea Alpha Lab Pro — Visión IA, Biomecánica 33 Puntos & Plan Adaptativo
              </h3>
              <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                Entrena con visión artificial en duela, seguimiento de tiro y prescripción automática de rutinas basada en tus fallas reales.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => setMode('pro')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-[#d1fe17] text-black text-xs font-black hover:brightness-110 transition shadow-lg shadow-lime-950/40 cursor-pointer"
                >
                  ⚡ Activar Membresía Alpha Pro ($99 MXN)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. PESTAÑA 1: CÁMARA IA CON AUTO-CALIBRACIÓN Y HOMOGRAFÍA */}
      {activeTab === 'camara' && (
        <AlphaCameraStudio 
          activeAthlete={activePlayer} 
          onSelectAthlete={setSelectedPlayerId}
          availableAthletes={store.players}
          isCoachOrMaster={true}
        />
      )}

      {/* 3. PESTAÑA 2: BIOMECÁNICA 33 PUNTOS */}
      {activeTab === 'biomecanica' && (
        <div className="space-y-3">
          <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-zinc-400 tracking-wider">
                  Checkpoints de Tiro (Swish AI + Kima)
                </span>
                <h3 className="text-sm font-black text-white mt-0.5">
                  Cadena Cinética en Tiempo Real
                </h3>
              </div>
              <span className="text-2xl font-black font-mono text-[#d1fe17]">91/100</span>
            </div>

            <div className="mt-3 space-y-2">
              <div className="p-2.5 bg-[#09090b] rounded-xl border border-[#27272a] flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">Flexión de Rodillas</span>
                  <span className="text-[10px] text-zinc-400 font-mono">118° (Ideal: 110°–125°)</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                  ÓPTIMA
                </span>
              </div>
              <div className="p-2.5 bg-[#09090b] rounded-xl border border-[#27272a] flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">Alineación de Codo</span>
                  <span className="text-[10px] text-zinc-400 font-mono">91° (Ideal: 85°–95°)</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                  ALINEADO
                </span>
              </div>
              <div className="p-2.5 bg-[#09090b] rounded-xl border border-[#27272a] flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white block">Punto de Liberación</span>
                  <span className="text-[10px] text-zinc-400 font-mono">Vértice del Salto</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                  PUNTO MÁS ALTO
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. PESTAÑA 3: ANALÍTICA & RADAR PRO */}
      {activeTab === 'analitica' && (
        <div className="space-y-3">
          <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-4 shadow-xl">
            <h3 className="text-xs font-black uppercase text-white tracking-wider mb-2">
              Métricas Avanzadas 14 Zonas FIBA
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#09090b] p-3 rounded-xl border border-[#27272a]">
                <span className="text-[9px] font-mono text-zinc-400 block uppercase">TC% Tradicional</span>
                <span className="text-xl font-black font-mono text-white tabular-nums">
                  {store.kpi.globalFgPct}%
                </span>
              </div>
              <div className="bg-[#09090b] p-3 rounded-xl border border-[#d1fe17]/40">
                <span className="text-[9px] font-mono text-[#d1fe17] block uppercase">eFG% Efectivo</span>
                <span className="text-xl font-black font-mono text-[#d1fe17] tabular-nums">
                  59.2%
                </span>
              </div>
              <div className="bg-[#09090b] p-3 rounded-xl border border-amber-500/30">
                <span className="text-[9px] font-mono text-amber-400 block uppercase">True Shooting</span>
                <span className="text-xl font-black font-mono text-amber-400 tabular-nums">
                  62.4%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. PESTAÑA 4: PLAN ADAPTATIVO IA ("CEREBRO ALPHA") */}
      {activeTab === 'plan_adaptativo' && (
        <div className="space-y-3">
          {diagnostic ? (
            <div className="space-y-3">
              {/* Diagnóstico de Causa Raíz */}
              <div className="bg-[#121215] border border-amber-500/40 rounded-2xl p-4 shadow-xl relative">
                <div className="flex items-center gap-2 mb-2">
                  <Brain className="w-5 h-5 text-amber-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    Diagnóstico de Causa Raíz IA
                  </span>
                </div>

                <div className="bg-[#09090b] p-3 rounded-xl border border-[#27272a] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">Zona con Mayor Debilidad:</span>
                    <span className="text-[10px] font-mono text-rose-400 font-black">
                      {diagnostic.weakestZoneName} ({diagnostic.zoneFgPct}% TC)
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-300 leading-snug">
                    <strong className="text-amber-400">Causa Raíz:</strong> {diagnostic.rootCause}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    <strong className="text-[#d1fe17]">Acción Sugerida:</strong> {diagnostic.suggestedAction}
                  </div>
                </div>
              </div>

              {/* Mutación del Plan de Entrenamiento */}
              <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-4 shadow-xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#d1fe17]" />
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      Drills Auto-Ajustados para Hoy
                    </span>
                  </div>
                  <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-[#d1fe17]/20 text-[#d1fe17] font-bold">
                    AUTO-MUTADO
                  </span>
                </div>

                <div className="space-y-2">
                  {diagnostic.recommendedDrills.map((drill) => (
                    <div key={drill.id} className="p-3 bg-[#09090b] rounded-xl border border-[#27272a] flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-white block">{drill.title}</span>
                        <span className="text-[9px] text-zinc-400 font-mono">
                          {drill.durationMinutes} min • {drill.intensity} Intensidad
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[#d1fe17] font-bold">
                        Asignado
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Registro de Evolución */}
              <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3.5 shadow-xl">
                <span className="text-[10px] font-mono uppercase text-zinc-400 block mb-1 font-bold">
                  Historial de Aprendizaje del Cerebro Alpha
                </span>
                <div className="space-y-1">
                  {diagnostic.evolutionLogs.map((log, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[10px] text-zinc-300 font-mono">
                      <span className="text-[#d1fe17]">•</span>
                      <span>{log}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 text-center text-zinc-500 font-mono text-xs">
              Cargando diagnóstico inteligente...
            </div>
          )}
        </div>
      )}
      {/* 6. PESTAÑA 5: COMPARATIVA VS. ÍDOLOS NBA/FIBA */}
      {activeTab === 'idolo' && (
        <div className="space-y-3">
          {activePlayer ? (
            <IdolBenchmarkTab
              athlete={activePlayer}
              sessions={[]}
            />
          ) : (
            <div className="p-4 text-center text-zinc-500 font-mono text-xs">
              No hay atleta seleccionado
            </div>
          )}
        </div>
      )}
    </div>
  );
}
