'use client';

import React, { useState } from 'react';
import { 
  TrendingUp, 
  Dumbbell, 
  Zap, 
  Share2, 
  Lock, 
  Sparkles, 
  Camera, 
  Award, 
  ShieldCheck, 
  CheckCircle2, 
  ExternalLink,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { BASKETBALL_MANUAL_CATALOG } from '@/src/data/basketballManualCatalog';
import { PHYSICAL_12_BENEFIT_CATALOG } from '@/src/data/physicalCatalog';
import { ImmuneAccessGuard, UserPlanTier } from '@/src/ai/immune/accessGuard';
import { VocalReportEngine } from '@/src/ai/vocal/reportVoiceEngine';

interface StudentExperienceProps {
  lane?: 'wild_wolves_club' | 'external_public';
  athleteName?: string;
  athleteId?: string;
  planTier?: UserPlanTier;
}

export default function StudentExperience({
  lane = 'wild_wolves_club',
  athleteName = 'Atleta Lobo',
  athleteId = 'ww-ath-current',
  planTier = 'free'
}: StudentExperienceProps) {
  const [activeTab, setActiveTab] = useState<'reto' | 'baloncesto' | 'fisico' | 'compartir'>('reto');
  const [selectedBasketballCat, setSelectedBasketballCat] = useState<'all' | 'ball_handling' | 'shooting'>('all');
  const [selectedPhysicalEnv, setSelectedPhysicalEnv] = useState<'all' | 'home' | 'calisthenics' | 'gym'>('all');
  const [remainingTrials, setRemainingTrials] = useState(5);

  const isClub = lane === 'wild_wolves_club';
  const referralLink = ImmuneAccessGuard.generateReferralLink(athleteId);

  // Filtered items
  const bballMoves = selectedBasketballCat === 'all' 
    ? BASKETBALL_MANUAL_CATALOG 
    : BASKETBALL_MANUAL_CATALOG.filter(m => m.category === selectedBasketballCat);

  const physicalMoves = selectedPhysicalEnv === 'all'
    ? PHYSICAL_12_BENEFIT_CATALOG
    : PHYSICAL_12_BENEFIT_CATALOG.filter(p => p.environment === selectedPhysicalEnv || p.environment === 'any');

  return (
    <div className="space-y-4 max-w-md mx-auto pb-12 font-sans select-none">
      {/* Lane Status Banner */}
      <div className="flex items-center justify-between px-1 text-[11px] font-mono">
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${isClub ? 'bg-[#d1fe17]' : 'bg-sky-400'} animate-pulse`} />
          <span className="font-bold text-white uppercase">
            {isClub ? '🐺 Atleta del Club • Deportivo Carmen Serdán' : '🌎 Atleta Externo • Modo Público'}
          </span>
        </div>
        <span className="text-[10px] text-zinc-400 uppercase font-bold">
          {planTier === 'pro' ? '👑 ALPHA PRO' : `TRIAL IA: ${remainingTrials} USOS`}
        </span>
      </div>

      {/* 4 Clean Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-[#121215] border border-[#27272a] rounded-2xl shadow-lg">
        <button
          onClick={() => setActiveTab('reto')}
          className={`py-2 rounded-xl text-[10px] font-bold font-mono transition flex flex-col items-center gap-0.5 cursor-pointer ${
            activeTab === 'reto' ? 'bg-[#d1fe17] text-black shadow-md font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Mi Reto 15–30d</span>
        </button>

        <button
          onClick={() => setActiveTab('baloncesto')}
          className={`py-2 rounded-xl text-[10px] font-bold font-mono transition flex flex-col items-center gap-0.5 cursor-pointer ${
            activeTab === 'baloncesto' ? 'bg-[#d1fe17] text-black shadow-md font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>Baloncesto</span>
        </button>

        <button
          onClick={() => setActiveTab('fisico')}
          className={`py-2 rounded-xl text-[10px] font-bold font-mono transition flex flex-col items-center gap-0.5 cursor-pointer ${
            activeTab === 'fisico' ? 'bg-[#d1fe17] text-black shadow-md font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Carga Física</span>
        </button>

        <button
          onClick={() => setActiveTab('compartir')}
          className={`py-2 rounded-xl text-[10px] font-bold font-mono transition flex flex-col items-center gap-0.5 cursor-pointer ${
            activeTab === 'compartir' ? 'bg-[#d1fe17] text-black shadow-md font-black' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Compartir</span>
        </button>
      </div>

      {/* TAB 1: MI RETO 15-30 DÍAS */}
      {activeTab === 'reto' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Scientific Longitudinal Results Delta Card */}
          <div className="p-4 bg-gradient-to-br from-[#121215] to-[#18181b] border border-emerald-500/30 rounded-3xl space-y-2.5 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-emerald-400">
                PROGRESO CIENTÍFICO VERIFICADO
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 text-[9px] font-mono font-bold">
                Día 1 vs Día 24
              </span>
            </div>
            <h3 className="text-base font-black text-white leading-tight">
              +4.8 cm de Salto Vertical &amp; +12% Efectividad de Tiro
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Tus evaluaciones inmutables demuestran una progresión sólida. Tu despegue a dos pies es más reactivo y tu codo mantiene la línea en lanzamientos de media distancia.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-center">
              <div className="p-2 bg-zinc-900 rounded-xl">
                <span className="text-[9px] text-zinc-500 block">Salto Día 1</span>
                <span className="text-sm font-bold text-zinc-300">38.0 cm</span>
              </div>
              <div className="p-2 bg-emerald-950/40 border border-emerald-500/40 rounded-xl">
                <span className="text-[9px] text-emerald-400 block">Salto Actual</span>
                <span className="text-sm font-black text-emerald-300">42.8 cm (+4.8)</span>
              </div>
            </div>
          </div>

          {/* Training Shot Execution Report Card (FREE FOREVER) */}
          <div className="p-4 bg-[#121215] border border-zinc-800 rounded-3xl space-y-2.5 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase text-[#d1fe17]">
                INFORME DE ENTRENAMIENTO (GRATIS DE POR VIDA)
              </span>
              <span className="text-[10px] font-mono text-zinc-400">Hoy</span>
            </div>
            <h4 className="text-sm font-black text-white">
              Ejecución Técnica de Tiro: 18/25 (72%)
            </h4>
            <div className="p-2.5 bg-zinc-900 rounded-2xl text-xs space-y-1">
              <p className="text-zinc-300">
                <strong>Variante Dominante:</strong> Suspensión Clásica en 1 Tiempo.
              </p>
              <p className="text-emerald-400 text-[11px]">
                ✅ Mano guía pasiva protegiendo el balón sin empuje de pulgar (Thumb Flick corregido).
              </p>
            </div>
            <a
              href={VocalReportEngine.createShotExecutionReportUrl({
                athleteName,
                totalShots: 25,
                makes: 18,
                pct: 72,
                variantNameES: 'Suspensión Clásica en 1 Tiempo',
                fixNoteES: 'Mano guía plana y cuello de cisne extendido al soltar.'
              })}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition"
            >
              <span>📲 Compartir Reporte por WhatsApp</span>
            </a>
          </div>

          {/* Recovery and Sleep Guidance */}
          <div className="p-4 bg-[#121215] border border-zinc-800 rounded-3xl space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase text-sky-400">
              RECUPERACIÓN, SUEÑO & ALIMENTACIÓN REAL
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Energía limpia basada en alimentos completos: frijol, huevo, avena, plátano y agua simple con pizca de sal marina. Duerme 8 horas y evita pantallas 30 minutos antes de acostarte.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: MUNDO BALONCESTO */}
      {activeTab === 'baloncesto' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Subfilter */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedBasketballCat('all')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedBasketballCat === 'all' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              Todos ({BASKETBALL_MANUAL_CATALOG.length})
            </button>
            <button
              onClick={() => setSelectedBasketballCat('ball_handling')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedBasketballCat === 'ball_handling' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              Bote / Handling
            </button>
            <button
              onClick={() => setSelectedBasketballCat('shooting')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedBasketballCat === 'shooting' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              Mecánica de Tiro
            </button>
          </div>

          {/* Moves List with Manual para Tontos */}
          <div className="space-y-2.5">
            {bballMoves.map(m => (
              <div key={m.id} className="p-3.5 bg-[#121215] border border-zinc-800 rounded-2xl space-y-2 shadow-md">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-black text-white">{m.nameES}</h4>
                    <span className="text-[10px] text-zinc-400 font-mono italic">{m.nameEN}</span>
                  </div>
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                    {m.category === 'ball_handling' ? 'Bote' : 'Tiro'}
                  </span>
                </div>

                <div className="p-2.5 bg-zinc-900 rounded-xl space-y-1 text-xs text-zinc-300">
                  <span className="text-[9px] font-mono text-zinc-500 uppercase font-bold block">Manual Paso a Paso:</span>
                  {m.stepsES.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[11px]">
                      <span className="text-[#d1fe17] font-mono font-bold">{idx + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>

                <div className="text-[11px] space-y-0.5">
                  <p className="text-rose-400">⚠️ <strong>Error común:</strong> {m.commonErrorES}</p>
                  <p className="text-emerald-400">🔧 <strong>Ajuste:</strong> {m.fixES}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MUNDO CARGA FÍSICA (12 BENEFIT CATEGORIES) */}
      {activeTab === 'fisico' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Environment Filter */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedPhysicalEnv('all')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedPhysicalEnv === 'all' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              12 Categorías
            </button>
            <button
              onClick={() => setSelectedPhysicalEnv('home')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedPhysicalEnv === 'home' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              🏠 En Casa
            </button>
            <button
              onClick={() => setSelectedPhysicalEnv('calisthenics')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedPhysicalEnv === 'calisthenics' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              🤸 Calistenia
            </button>
            <button
              onClick={() => setSelectedPhysicalEnv('gym')}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition whitespace-nowrap ${
                selectedPhysicalEnv === 'gym' ? 'bg-[#d1fe17] text-black' : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              🏋️ Gimnasio
            </button>
          </div>

          {/* Physical Exercises with ES/EN & Manual para Tontos */}
          <div className="space-y-2.5">
            {physicalMoves.map(p => (
              <div key={p.id} className="p-3.5 bg-[#121215] border border-zinc-800 rounded-2xl space-y-2 shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-mono font-bold text-[#d1fe17] uppercase block">
                      Cat. {p.categoryNumber} • {p.categoryNameES}
                    </span>
                    <h4 className="text-sm font-black text-white">{p.nameES}</h4>
                    <span className="text-[10px] text-zinc-400 font-mono italic">{p.nameEN}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold shrink-0 ${
                    p.minTier > 2 ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {p.minTier > 2 ? 'PRO' : 'GRATIS'}
                  </span>
                </div>

                <div className="p-2.5 bg-zinc-900 rounded-xl space-y-1 text-xs text-zinc-300">
                  <span className="text-[9px] font-mono text-zinc-500 uppercase font-bold block">Manual Paso a Paso:</span>
                  {p.stepsES.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-[11px]">
                      <span className="text-[#d1fe17] font-mono font-bold">{idx + 1}.</span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>

                <div className="text-[11px] space-y-0.5">
                  <p className="text-rose-400">⚠️ <strong>Error común:</strong> {p.commonErrorES}</p>
                  <p className="text-emerald-400">🔧 <strong>Ajuste:</strong> {p.fixES}</p>
                  <p className="text-zinc-500 text-[10px]">Material: {p.equipmentRequiredES}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: COMPARTIR Y PLAN */}
      {activeTab === 'compartir' && (
        <div className="space-y-3 animate-in fade-in">
          {/* Referral Card */}
          <div className="p-4 bg-gradient-to-br from-[#121215] to-[#18181b] border border-[#d1fe17]/40 rounded-3xl space-y-3 shadow-xl">
            <div className="flex items-center gap-2 text-[#d1fe17]">
              <Share2 className="w-5 h-5" />
              <h3 className="text-sm font-black uppercase tracking-wider">Tu Enlace de Atleta Referido</h3>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Invita a amigos de la escuela o compañeros de juego a entrenar con la tecnología de Wild Wolves. Cuando se registren con tu enlace, su progreso quedará vinculado a ti.
            </p>
            <div className="p-2.5 bg-zinc-900 border border-zinc-700 rounded-xl font-mono text-[11px] text-zinc-300 break-all select-all">
              {referralLink}
            </div>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`¡Hola! Te comparto la app de baloncesto Wild Wolves CDMX con análisis de tiro IA y salto vertical. Regístrate aquí: ${referralLink}`)}`}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-xl bg-[#d1fe17] text-black font-black text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-lime-950/40 active:scale-95 transition"
            >
              <span>📲 Compartir por WhatsApp</span>
            </a>
          </div>

          {/* Upgrade Card to Alpha Lab Pro */}
          <div className="p-4 bg-[#121215] border border-amber-500/40 rounded-3xl space-y-2.5 shadow-xl">
            <div className="flex items-center gap-2 text-amber-400">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-sm font-black uppercase tracking-wider">Plan ALPHA LAB PRO</h3>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Desbloquea análisis ilimitados de Cámara IA a 30 FPS, Salto Bosco, GameFilm oficial, los 12 ídolos NBA/WNBA y rutinas de niveles 3 al 8.
            </p>
            <a
              href={VocalReportEngine.createCoachContactInquiryUrl(athleteName, athleteId)}
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-black text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-950/40 active:scale-95 transition"
            >
              <span>👑 Consultar Activación con Coach Ricardo</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
