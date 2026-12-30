'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Dna,
  Zap,
  Shield,
  Flame,
  Award,
  Clock,
  Dumbbell,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  HeartPulse,
  User,
  Star,
  Activity,
  Check
} from 'lucide-react';
import {
  AthleteDNA,
  AthleteDNAFitnessLevel,
  deriveAthleteDNAProps,
  Position
} from '../../types/wildwolves';
import { useWildWolvesStore } from '../../store/useWildWolvesStore';

export interface AthleteDNAWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  athleteId?: string;
  initialDNA?: Partial<AthleteDNA>;
  onSave?: (dna: AthleteDNA) => void;
}

interface IdolOption {
  id: string;
  name: string;
  league: 'NBA' | 'WNBA';
  team: string;
  position: Position;
  tagline: string;
  avatarPlaceholder: string;
}

const IDOL_OPTIONS: IdolOption[] = [
  { id: 'Curry', name: 'Stephen Curry', league: 'NBA', team: 'Warriors', position: 'Base', tagline: 'Tirador Legendario & Gravedad Ofensiva', avatarPlaceholder: 'SC' },
  { id: 'Bryant', name: 'Kobe Bryant', league: 'NBA', team: 'Lakers', position: 'Escolta', tagline: 'Mamba Mentality & Tiro Tras Bote', avatarPlaceholder: 'KB' },
  { id: 'Jordan', name: 'Michael Jordan', league: 'NBA', team: 'Bulls', position: 'Escolta', tagline: 'Dominio Aéreo, Media Distancia & Clutch', avatarPlaceholder: 'MJ' },
  { id: 'James', name: 'LeBron James', league: 'NBA', team: 'Lakers', position: 'Alero', tagline: 'Poder Físico, Transición & Visión de Campo', avatarPlaceholder: 'LJ' },
  { id: 'Durant', name: 'Kevin Durant', league: 'NBA', team: 'Suns', position: 'Alero', tagline: 'Lanzamiento Indefendible & Eficiencia Pura', avatarPlaceholder: 'KD' },
  { id: 'Jokic', name: 'Nikola Jokić', league: 'NBA', team: 'Nuggets', position: 'Pívot', tagline: 'Control de Ritmo, Posteo & Pases de Elite', avatarPlaceholder: 'NJ' },
  { id: 'Wembanyama', name: 'Victor Wembanyama', league: 'NBA', team: 'Spurs', position: 'Pívot', tagline: 'Envergadura 2.40m, Bloqueo & Rango 3PT', avatarPlaceholder: 'VW' },
  { id: 'Clark', name: 'Caitlin Clark', league: 'WNBA', team: 'Fever', position: 'Base', tagline: 'Rango Logo 3PT, Asistencias & Transición Rápida', avatarPlaceholder: 'CC' },
  { id: 'Wilson', name: 'A\'ja Wilson', league: 'WNBA', team: 'Aces', position: 'Ala-Pívot', tagline: 'Poder Bajo el Aro, Tapones & Media Vuelta', avatarPlaceholder: 'AW' },
  { id: 'Ionescu', name: 'Sabrina Ionescu', league: 'WNBA', team: 'Liberty', position: 'Base', tagline: 'Récord de Triples, Pick & Roll & Liderazgo', avatarPlaceholder: 'SI' },
  { id: 'Stewart', name: 'Breanna Stewart', league: 'WNBA', team: 'Liberty', position: 'Ala-Pívot', tagline: 'Versatilidad All-Around, Envergadura & Campeona', avatarPlaceholder: 'BS' },
];

export default function AthleteDNAWizardModal({
  isOpen,
  onClose,
  athleteId,
  initialDNA,
  onSave
}: AthleteDNAWizardModalProps) {
  const { players, activePlayerId, updateAthleteDNA } = useWildWolvesStore();

  const targetId = athleteId || activePlayerId;
  const targetAthlete = useMemo(
    () => players.find(p => p.id === targetId) || players[0],
    [players, targetId]
  );

  // Form State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [gender, setGender] = useState<'varonil' | 'femenil'>(
    initialDNA?.gender || targetAthlete?.dna?.gender || 'varonil'
  );
  const [age, setAge] = useState<number>(
    initialDNA?.age || targetAthlete?.dna?.age || 15
  );
  const [position, setPosition] = useState<Position>(
    initialDNA?.position || targetAthlete?.dna?.position || targetAthlete?.position || 'Base'
  );
  const [trainingEnvironment, setTrainingEnvironment] = useState<'calistenia' | 'gimnasio' | 'hibrido'>(
    initialDNA?.trainingEnvironment || targetAthlete?.dna?.trainingEnvironment || 'hibrido'
  );
  const [fitnessLevel, setFitnessLevel] = useState<AthleteDNAFitnessLevel>(
    initialDNA?.fitnessLevel || targetAthlete?.dna?.fitnessLevel || 'competitivo'
  );
  const [dailyHours, setDailyHours] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>(
    (initialDNA?.dailyHours || targetAthlete?.dna?.dailyHours || 3) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
  );
  const [favoriteIdolId, setFavoriteIdolId] = useState<string>(
    initialDNA?.favoriteIdolId || targetAthlete?.dna?.favoriteIdolId || 'Curry'
  );
  const [subscriptionTier, setSubscriptionTier] = useState<'free' | 'pro'>(
    initialDNA?.subscriptionTier || targetAthlete?.dna?.subscriptionTier || 'pro'
  );
  const [freeAiTrialsRemaining, setFreeAiTrialsRemaining] = useState<number>(
    initialDNA?.freeAiTrialsRemaining ?? targetAthlete?.dna?.freeAiTrialsRemaining ?? 1
  );
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  // Sync state whenever athlete or initialDNA changes
  useEffect(() => {
    if (targetAthlete?.dna) {
      setGender(initialDNA?.gender || targetAthlete.dna.gender);
      setAge(initialDNA?.age || targetAthlete.dna.age);
      setPosition(initialDNA?.position || targetAthlete.dna.position);
      setTrainingEnvironment(initialDNA?.trainingEnvironment || targetAthlete.dna.trainingEnvironment);
      setFitnessLevel(initialDNA?.fitnessLevel || targetAthlete.dna.fitnessLevel);
      setDailyHours(initialDNA?.dailyHours || targetAthlete.dna.dailyHours);
      setFavoriteIdolId(initialDNA?.favoriteIdolId || targetAthlete.dna.favoriteIdolId);
      setSubscriptionTier(initialDNA?.subscriptionTier || targetAthlete.dna.subscriptionTier);
      setFreeAiTrialsRemaining(initialDNA?.freeAiTrialsRemaining ?? targetAthlete.dna.freeAiTrialsRemaining ?? 1);
    }
  }, [targetAthlete, initialDNA]);

  // Derived properties via canonical helper
  const derivedProps = useMemo(() => {
    return deriveAthleteDNAProps(gender, age);
  }, [gender, age]);

  // Dynamic Age Block Badge
  const ageGroupBadge = useMemo(() => {
    switch (derivedProps.ageGroup) {
      case '10-12':
        return {
          title: 'Bloque Infantil 10–12: Fundamentos Lúdicos',
          desc: 'Enfoque biomecánico en coordinación motriz, tiro sin deformación y aprendizaje lúdico.',
          badgeClass: 'bg-amber-500/10 border-amber-500/40 text-amber-300'
        };
      case '13-15':
        return {
          title: 'Bloque Juvenil 13–15: Prioridad Técnica y Control Corporal',
          desc: 'Alineación de codo a 90°, desaceleración en 2 tiempos y control de arco continuo.',
          badgeClass: 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
        };
      case '16-18':
        return {
          title: 'Bloque Elite 16–18: Potencia y Táctica',
          desc: 'Carga pliométrica, tiro en transición de alta velocidad y lectura ofensiva avanzada.',
          badgeClass: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
        };
      case '19+':
        return {
          title: 'Bloque Mayor 19+: Rendimiento Avanzado',
          desc: 'Optimización de fatiga, economía de movimiento y consistencia mecánica FIBA.',
          badgeClass: 'bg-purple-500/10 border-purple-500/40 text-purple-300'
        };
    }
  }, [derivedProps.ageGroup]);

  // Dynamic Ball Size Badge
  const ballBadge = useMemo(() => {
    if (gender === 'femenil') {
      return {
        label: 'Balón Oficial #6 • Enfoque Biomecánico Femenil',
        desc: 'Circunferencia oficial 72.4–73.7 cm (FIBA). Ajusta peso y palanca articular para óptima aceleración.',
        badgeClass: 'bg-rose-500/10 border-rose-500/40 text-rose-300'
      };
    }
    if (age <= 12) {
      return {
        label: 'Balón Oficial #6 • Enfoque Biomecánico Femenil / Infantil',
        desc: 'Adaptación articular para menores de 13 años. Evita compensaciones en hombro y muñeca.',
        badgeClass: 'bg-amber-500/10 border-amber-500/40 text-amber-300'
      };
    }
    return {
      label: 'Balón Oficial #7 • Varonil FIBA',
      desc: 'Circunferencia reglamentaria 74.9–78.0 cm (FIBA). Resistencia de duela oficial Carmen Serdán.',
      badgeClass: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
    };
  }, [gender, age]);

  // Dynamic Ultra Instinto Badge
  const isUltraInstinto = dailyHours >= 6 || fitnessLevel === 'ultra_instinto';

  const handleSave = () => {
    const finalDNA: AthleteDNA = {
      gender,
      age,
      ageGroup: derivedProps.ageGroup,
      ballSize: derivedProps.ballSize,
      position,
      trainingEnvironment,
      fitnessLevel,
      dailyHours,
      favoriteIdolId,
      subscriptionTier,
      freeAiTrialsRemaining
    };

    if (targetAthlete) {
      updateAthleteDNA(targetAthlete.id, finalDNA);
    }
    onSave?.(finalDNA);

    setShowSavedFeedback(true);
    setTimeout(() => {
      setShowSavedFeedback(false);
      onClose();
    }, 900);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-[#0B0E14] border border-emerald-500/30 rounded-2xl shadow-2xl shadow-black/80 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="relative px-5 py-4 border-b border-zinc-800/80 bg-gradient-to-r from-emerald-950/30 via-zinc-900/60 to-zinc-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Dna className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-white uppercase">
                  Configura tu ADN Atlético
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  60 Segundos
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Atleta: <span className="font-semibold text-zinc-200">{targetAthlete?.name || 'Lobo CDMX'}</span> • Deportivo Carmen Serdán
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar modal"
            className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wizard Steps Navigation Bar */}
        <div className="grid grid-cols-3 border-b border-zinc-800/70 bg-zinc-950/60 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`py-2.5 px-3 flex items-center justify-center gap-2 transition-all border-b-2 ${
              step === 1
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-zinc-800 text-[11px] flex items-center justify-center">1</span>
            <span className="truncate">Biometría & FIBA</span>
          </button>
          <button
            type="button"
            onClick={() => setStep(2)}
            className={`py-2.5 px-3 flex items-center justify-center gap-2 transition-all border-b-2 ${
              step === 2
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-zinc-800 text-[11px] flex items-center justify-center">2</span>
            <span className="truncate">Carga & Entorno</span>
          </button>
          <button
            type="button"
            onClick={() => setStep(3)}
            className={`py-2.5 px-3 flex items-center justify-center gap-2 transition-all border-b-2 ${
              step === 3
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-zinc-800 text-[11px] flex items-center justify-center">3</span>
            <span className="truncate">Ídolo & Membresía</span>
          </button>
        </div>

        {/* Dynamic Context Header Badges (Always visible at top of modal) */}
        <div className="px-5 py-3 bg-zinc-950/90 border-b border-zinc-800/60 space-y-2">
          {/* Ball & Age Group live badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-colors ${ballBadge.badgeClass}`}>
              <Shield className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="font-extrabold uppercase text-[11px] truncate">{ballBadge.label}</div>
                <div className="text-[10px] opacity-80 truncate">{ballBadge.desc}</div>
              </div>
            </div>

            <div className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-colors ${ageGroupBadge.badgeClass}`}>
              <Activity className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="font-extrabold uppercase text-[11px] truncate">{ageGroupBadge.title}</div>
                <div className="text-[10px] opacity-80 truncate">{ageGroupBadge.desc}</div>
              </div>
            </div>
          </div>

          {/* Ultra Instinto Alert Banner */}
          {isUltraInstinto && (
            <div className="p-2.5 rounded-xl border border-orange-500/50 bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-orange-500/20 text-orange-300 flex items-start gap-2.5 animate-in fade-in duration-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-400 animate-pulse" />
              <div className="text-xs">
                <span className="font-black uppercase tracking-wider">
                  Modo Ultra Instinto (6h+): Bloques con Recuperación Obligatoria
                </span>
                <p className="text-[11px] text-zinc-300 mt-0.5">
                  Volumen competitivo intenso. El sistema Wild Wolves agenda protocolos automáticos de regeneración muscular y prevención articular.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Body Steps */}
        <div className="p-5 overflow-y-auto space-y-5 text-zinc-200 flex-1">
          {/* STEP 1: Biometría & Posición */}
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Rama / Género */}
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-400 mb-2">
                  Rama Biomecánica FIBA
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGender('varonil')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      gender === 'varonil'
                        ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-md shadow-emerald-500/10'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="text-sm font-black flex items-center justify-between">
                      <span>Rama Varonil</span>
                      {gender === 'varonil' && <Check className="w-4 h-4 text-emerald-400" />}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      {age >= 13 ? 'Balón Oficial #7 FIBA' : 'Balón Oficial #6 (Infantil)'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGender('femenil')}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      gender === 'femenil'
                        ? 'bg-rose-500/15 border-rose-500 text-white shadow-md shadow-rose-500/10'
                        : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                    }`}
                  >
                    <div className="text-sm font-black flex items-center justify-between">
                      <span>Rama Femenil</span>
                      {gender === 'femenil' && <Check className="w-4 h-4 text-rose-400" />}
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Balón Oficial #6 FIBA en todas las categorías
                    </p>
                  </button>
                </div>
              </div>

              {/* Edad Slider & Selector */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase text-zinc-400">
                    Edad del Atleta: <span className="text-emerald-400 text-sm font-black">{age} años</span>
                  </label>
                  <span className="text-[11px] text-zinc-400 font-semibold bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                    Categoría: {derivedProps.ageGroup}
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={35}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-2 bg-zinc-800 rounded-lg appearance-none"
                />
                <div className="flex justify-between text-[10px] text-zinc-500 font-bold mt-1">
                  <span>10 años (Infantil)</span>
                  <span>15 años (Juvenil)</span>
                  <span>18 años (Elite)</span>
                  <span>25+ años (Mayor)</span>
                </div>
              </div>

              {/* Posición en Duela */}
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-400 mb-2">
                  Posición Principal en Cancha
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(['Base', 'Escolta', 'Alero', 'Ala-Pívot', 'Pívot'] as Position[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => setPosition(pos)}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        position === pos
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-black shadow-sm shadow-emerald-500/20'
                          : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-bold">{pos}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Entorno & Nivel Físico */}
          {step === 2 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Entorno de Entrenamiento */}
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-400 mb-2">
                  Entorno Principal de Entrenamiento
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'calistenia', title: 'Calistenia & Duela', desc: 'Peso corporal, barras, conos y sprints' },
                    { id: 'gimnasio', title: 'Gimnasio de Fuerza', desc: 'Mancuernas, barras olímpicas y poleas' },
                    { id: 'hibrido', title: 'Híbrido Lobo', desc: 'Pesas + duela Carmen Serdán + pliometría' },
                  ].map((env) => (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() => setTrainingEnvironment(env.id as 'calistenia' | 'gimnasio' | 'hibrido')}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        trainingEnvironment === env.id
                          ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-md shadow-emerald-500/10'
                          : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-black text-zinc-100 flex items-center justify-between">
                        <span>{env.title}</span>
                        {trainingEnvironment === env.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-1 leading-snug">{env.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Horas Diarias de Entrenamiento */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase text-zinc-400">
                    Horas Diarias de Entrenamiento: <span className="text-emerald-400 text-sm font-black">{dailyHours} hrs / día</span>
                  </label>
                  {dailyHours >= 6 && (
                    <span className="text-[10px] font-black uppercase text-orange-400 bg-orange-500/20 px-2 py-0.5 rounded border border-orange-500/30">
                      Carga Ultra Instinto
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-8 gap-1.5">
                  {([1, 2, 3, 4, 5, 6, 7, 8] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setDailyHours(h)}
                      className={`py-2 rounded-lg border text-xs font-bold transition-all ${
                        dailyHours === h
                          ? h >= 6
                            ? 'bg-orange-500/30 border-orange-500 text-orange-300 font-black'
                            : 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-black'
                          : 'bg-zinc-900/70 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              {/* Nivel de Condición Física */}
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-400 mb-2">
                  Nivel Atlético Actual
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'nivel_0', title: 'Nivel 0: Iniciación', desc: 'Retorno o primeros fundamentos' },
                    { id: 'base', title: 'Base: Formativo', desc: 'Constancia física y técnica base' },
                    { id: 'competitivo', title: 'Competitivo: Liga CDMX', desc: 'Ritmo de juego formal e intercolegial' },
                    { id: 'elite', title: 'Elite: Selección Estatal', desc: 'Alto rendimiento y potencia explosiva' },
                    { id: 'ultra_instinto', title: 'Ultra Instinto: Lobo Pro', desc: 'Máximo volumen, requiere descanso programado' },
                  ].map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setFitnessLevel(lvl.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        fitnessLevel === lvl.id
                          ? lvl.id === 'ultra_instinto'
                            ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                            : 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div className="text-xs font-black text-zinc-100 flex items-center justify-between">
                        <span>{lvl.title}</span>
                        {fitnessLevel === lvl.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-0.5">{lvl.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Ídolo & Membresía */}
          {step === 3 && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* NBA / WNBA Idol Chips */}
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                  Ídolo de Referencia Biomecánica (NBA / WNBA)
                </label>
                <p className="text-[11px] text-zinc-400 mb-2.5">
                  El motor Alpha Lab comparará tu mecánica de tiro y tendencias de 14 zonas contra este referente:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {IDOL_OPTIONS.map((idol) => {
                    const isSelected = favoriteIdolId.toLowerCase() === idol.id.toLowerCase();
                    return (
                      <button
                        key={idol.id}
                        type="button"
                        onClick={() => setFavoriteIdolId(idol.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                          isSelected
                            ? idol.league === 'WNBA'
                              ? 'bg-rose-500/15 border-rose-500 text-white shadow-md shadow-rose-500/10'
                              : 'bg-emerald-500/15 border-emerald-500 text-white shadow-md shadow-emerald-500/10'
                            : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                            idol.league === 'WNBA' ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {idol.avatarPlaceholder}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-zinc-100 truncate">{idol.name}</span>
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                idol.league === 'WNBA'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              }`}
                            >
                              {idol.league}
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-400 truncate">{idol.tagline}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nivel de Membresía */}
              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-zinc-200">Membresía Alpha Lab Pro</span>
                    <p className="text-[10px] text-zinc-400">
                      Desbloquea comparativa radar de 14 zonas, CV frame-by-frame y ajustes diarios de IA
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSubscriptionTier('free')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        subscriptionTier === 'free'
                          ? 'bg-zinc-700 text-white border border-zinc-500'
                          : 'bg-zinc-900 text-zinc-400 hover:text-white'
                      }`}
                    >
                      Free ({freeAiTrialsRemaining} IA)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubscriptionTier('pro')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                        subscriptionTier === 'pro'
                          ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                          : 'bg-zinc-900 text-zinc-400 hover:text-emerald-300'
                      }`}
                    >
                      🐺 ALPHA PRO
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-zinc-950 border-t border-zinc-800/80 flex items-center justify-between">
          <div>
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as any)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
            ) : (
              <span className="text-[11px] text-zinc-500">Paso 1 de 3</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as any)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-black font-extrabold text-xs rounded-xl shadow-md shadow-emerald-950 transition-all"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={showSavedFeedback}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-black text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all uppercase tracking-wider"
              >
                {showSavedFeedback ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-black animate-bounce" />
                    <span>¡ADN Guardado!</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-black" />
                    <span>Guardar ADN Atlético</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
