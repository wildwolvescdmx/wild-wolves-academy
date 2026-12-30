'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  Flame, 
  Target, 
  Users, 
  Calendar, 
  Activity, 
  Sparkles, 
  CheckCircle2, 
  ArrowUpRight,
  TrendingUp,
  Layers,
  Dumbbell,
  Crown,
  GraduationCap,
  ChevronDown
} from 'lucide-react';
import { Division } from './types/wildwolves';
import { useWildWolvesStore } from './store/useWildWolvesStore';
import { useSubscriptionTier } from '@/hooks/useSubscriptionTier';
import BottomNav, { MainTabType } from './components/BottomNav';
import CanchaModule from './modules/cancha/CanchaModule';
import EntrenosModule from './modules/entrenos/EntrenosModule';
import ClubModule from './modules/club/ClubModule';
import PizarraTacticalModule from './modules/pizarra/PizarraTacticalModule';
import AlphaLabProModule from './modules/alpha-lab/AlphaLabProModule';
import FisicoProgressionModule from './modules/fisico/FisicoProgressionModule';
import BunkerBottomSheet, { PortalType } from './components/layout/BunkerBottomSheet';
import { 
  AlumnoFreePortal, 
  AlumnoAlphaProPortal, 
  PapaTutorPortal, 
  CoachMasterHQPortal 
} from './modules/portals';
import { SyncStatusPill } from './components/SyncStatusPill';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { AuthPortal } from './modules/auth/AuthPortal';
import { ProSubscriptionPanel } from './modules/coach/ProSubscriptionPanel';

export type ExtendedTabType = 
  | MainTabType 
  | 'entrenos'
  | 'pagos_pro'
  | 'portal_alumno' 
  | 'portal_alumno_pro' 
  | 'portal_tutor' 
  | 'portal_coach';

export default function WildWolvesPWAApp() {
  const store = useWildWolvesStore();
  const searchParams = useSearchParams();
  const { isPro, setMode } = useSubscriptionTier();
  const [activeTab, setActiveTab] = useState<ExtendedTabType>('club');
  const [activeRole, setActiveRole] = useState<PortalType>('coach_master');
  const [isBunkerModalOpen, setIsBunkerModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [roleToast, setRoleToast] = useState<string | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (
      tabParam === 'club' ||
      tabParam === 'asistencia' ||
      tabParam === 'fisico' ||
      tabParam === 'pizarra' ||
      tabParam === 'entrenos' ||
      tabParam === 'alphalab' ||
      tabParam === 'cancha' ||
      tabParam === 'portal_alumno' ||
      tabParam === 'portal_alumno_free' ||
      tabParam === 'portal_alumno_pro' ||
      tabParam === 'portal_tutor' ||
      tabParam === 'portal_coach'
    ) {
      if (tabParam === 'cancha') {
        setActiveTab('asistencia');
      } else if (tabParam === 'portal_alumno_free') {
        setActiveTab('portal_alumno');
        setActiveRole('alumno_free');
      } else if (tabParam === 'portal_alumno_pro') {
        setActiveTab('portal_alumno_pro');
        setActiveRole('alumno_pro');
      } else if (tabParam === 'portal_tutor') {
        setActiveTab('portal_tutor');
        setActiveRole('tutor');
      } else if (tabParam === 'portal_coach') {
        setActiveTab('portal_coach');
        setActiveRole('coach_master');
      } else {
        setActiveTab(tabParam as ExtendedTabType);
      }
    }
  }, [searchParams]);

  const divisions: (Division | 'Todas')[] = ['Todas', 'Juvenil', 'Varonil', 'Femenil'];
  const isPortalView = 
    activeTab === 'portal_alumno' || 
    activeTab === 'portal_alumno_pro' || 
    activeTab === 'portal_tutor' || 
    activeTab === 'portal_coach';

  const handleRoleSelect = (newRole: PortalType) => {
    setActiveRole(newRole);
    if (newRole === 'coach_master') {
      setActiveTab('portal_coach');
      setMode('pro');
      setRoleToast('Vista cambiada a: Coach / Master HQ');
    } else if (newRole === 'alumno_pro') {
      setActiveTab('portal_alumno_pro');
      setMode('pro');
      setRoleToast('Vista cambiada a: Alumno Alpha Pro');
    } else if (newRole === 'alumno_free') {
      setActiveTab('portal_alumno');
      setMode('free');
      setRoleToast('Vista cambiada a: Alumno Demo (Free)');
    } else if (newRole === 'tutor') {
      setActiveTab('portal_tutor');
      setRoleToast('Vista cambiada a: Padre Demo (Tutor)');
    }
    setTimeout(() => setRoleToast(null), 2500);
  };

  const getRoleHeaderBadge = () => {
    switch (activeRole) {
      case 'coach_master':
        return { label: 'Coach', icon: Crown, color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' };
      case 'alumno_pro':
        return { label: 'Alpha Pro', icon: Sparkles, color: 'text-amber-300 border-amber-500/40 bg-amber-500/10' };
      case 'alumno_free':
        return { label: 'Alumno Demo', icon: GraduationCap, color: 'text-zinc-300 border-zinc-700 bg-zinc-800' };
      case 'tutor':
        return { label: 'Padre Demo', icon: Users, color: 'text-sky-300 border-sky-500/40 bg-sky-500/10' };
    }
  };

  const roleBadge = getRoleHeaderBadge();
  const RoleIcon = roleBadge.icon;

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans pb-20 antialiased selection:bg-[#d1fe17] selection:text-black w-full max-w-full overflow-x-hidden">
      {/* 1. TOP HEADER BRANDING & ALWAYS-VISIBLE MOBILE ROLE SWITCHER */}
      <header className="sticky top-0 z-40 bg-[#09090b]/95 backdrop-blur-xl border-b border-[#27272a] px-3 py-2 select-none w-full max-w-full">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          {/* Logo y Nombre */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#d1fe17] flex items-center justify-center text-black font-black font-mono text-sm shadow-[0_0_12px_rgba(209,254,23,0.3)] shrink-0">
              WW
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs font-black uppercase tracking-tight text-white leading-none truncate">
                  WILD WOLVES <span className="text-[#d1fe17]">CDMX</span>
                </h1>
                <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-[#27272a] text-[#d1fe17] font-bold shrink-0">
                  OFFLINE
                </span>
              </div>
              <span className="text-[9px] text-zinc-400 font-mono tracking-tighter truncate block">
                Carmen Serdán // OS
              </span>
            </div>
          </div>

          {/* ALWAYS-VISIBLE ROLE PILL BUTTON & SYNC STATUS */}
          <div className="flex items-center gap-1.5 shrink-0">
            <SyncStatusPill />
            <button
              type="button"
              onClick={() => setIsBunkerModalOpen(true)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold transition border cursor-pointer active:scale-95 shadow-sm ${roleBadge.color}`}
              title="Cambiar Rol de Usuario (Coach / Alumno / Tutor)"
            >
              <RoleIcon className="w-3.5 h-3.5" />
              <span className="truncate max-w-[85px]">{roleBadge.label}</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>
          </div>
        </div>

        {/* SELECTOR DE DIVISIÓN ACTIVA Y PORTALES DEDICADOS */}
        <div className="max-w-md mx-auto mt-2 flex items-center justify-between gap-1 overflow-x-auto pb-0.5 scrollbar-none">
          <div className="flex items-center gap-1">
            {divisions.map((div) => (
              <button
                key={div}
                onClick={() => store.setActiveDivision(div)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition whitespace-nowrap cursor-pointer ${
                  store.activeDivision === div
                    ? 'bg-[#d1fe17] text-black shadow-sm'
                    : 'bg-[#121215] text-zinc-400 border border-[#27272a] hover:text-white'
                }`}
              >
                {div === 'Todas' ? 'Todas' : `${div}`}
              </button>
            ))}
          </div>

          {/* ACCESOS DIRECTOS A PORTALES DEDICADOS */}
          <div className="flex items-center gap-1 shrink-0 pl-1 border-l border-[#27272a]">
            <button
              onClick={() => handleRoleSelect('alumno_free')}
              className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                activeRole === 'alumno_free'
                  ? 'bg-emerald-400 text-black font-black shadow-sm'
                  : 'bg-[#121215] text-zinc-400 border border-[#27272a] hover:text-white'
              }`}
              title="Portal Alumno Free: 14 Zonas & Heatmap"
            >
              Demo Free
            </button>
            <button
              onClick={() => handleRoleSelect('alumno_pro')}
              className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold transition whitespace-nowrap flex items-center gap-0.5 cursor-pointer ${
                activeRole === 'alumno_pro'
                  ? 'bg-gradient-to-r from-amber-400 to-[#d1fe17] text-black font-black shadow-sm'
                  : 'bg-[#121215] text-amber-400/90 border border-amber-500/30 hover:text-amber-200'
              }`}
              title="Portal Alumno Alpha Pro: Telemetría & Ídolos"
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>Alpha Pro</span>
            </button>
            <button
              onClick={() => handleRoleSelect('tutor')}
              className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                activeRole === 'tutor'
                  ? 'bg-sky-400 text-black font-black shadow-sm'
                  : 'bg-[#121215] text-zinc-400 border border-[#27272a] hover:text-white'
              }`}
              title="Portal Tutor: Calendario y $50/Clase"
            >
              Tutor
            </button>
            <button
              onClick={() => handleRoleSelect('coach_master')}
              className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold transition whitespace-nowrap cursor-pointer ${
                activeRole === 'coach_master'
                  ? 'bg-rose-500 text-white font-black shadow-sm'
                  : 'bg-[#121215] text-zinc-400 border border-[#27272a] hover:text-white'
              }`}
              title="Portal Coach Master HQ: Combine & Scrimmage"
            >
              Coach HQ
            </button>
          </div>
        </div>
      </header>

      {/* CONFIRMATION TOAST WHEN SWITCHING ROLES */}
      {roleToast && (
        <div className="fixed top-16 inset-x-4 z-50 max-w-sm mx-auto p-2.5 rounded-2xl bg-black/90 backdrop-blur-xl border border-[#d1fe17]/60 shadow-2xl flex items-center gap-2 text-xs font-mono font-bold text-[#d1fe17] animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-[#d1fe17]" />
          <span>{roleToast}</span>
        </div>
      )}

      {/* 2. RESUMEN BENTO (SOLO EN PESTAÑA PERFIL / CLUB O DUELA) */}
      {(activeTab === 'club' || activeTab === 'asistencia') && (
        <section className="max-w-md mx-auto px-3 pt-3 pb-1">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[9px] font-mono uppercase tracking-wider">Atletas Activos</span>
                <Users className="w-3.5 h-3.5 text-[#d1fe17]" />
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-black text-white font-mono tabular-nums">
                  {store.kpi.totalActivePlayers}
                </span>
                <span className="text-[9px] font-mono text-[#d1fe17]">Carmen Serdán</span>
              </div>
            </div>

            <div className="bg-[#121215] border border-[#27272a] p-3 rounded-2xl shadow-lg relative overflow-hidden">
              <div className="flex items-center justify-between text-zinc-400">
                <span className="text-[9px] font-mono uppercase tracking-wider">Efectividad TC%</span>
                <Target className="w-3.5 h-3.5 text-[#d1fe17]" />
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-xl font-black text-[#d1fe17] font-mono tabular-nums">
                  {store.kpi.globalFgPct}%
                </span>
                <span className="text-[9px] font-mono text-zinc-400">14 Zonas</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. MÓDULO ACTIVO SEGÚN PESTAÑA */}
      <main className="max-w-md mx-auto px-3 pt-2">
        {/* BANNER DE RETORNO RÁPIDO SI ESTÁ EN PORTAL DEDICADO */}
        {isPortalView && (
          <div className="mb-3 p-2.5 rounded-xl bg-[#121215] border border-[#27272a] flex items-center justify-between text-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-pulse" />
              <span className="font-mono text-zinc-200 text-[11px] font-bold">
                {activeTab === 'portal_alumno' && '🐺 Portal Alumno • 14 Zonas & Heatmap'}
                {activeTab === 'portal_alumno_pro' && '🐺 Portal Alumno • Alpha Pro Telemetría'}
                {activeTab === 'portal_tutor' && '👨‍👧 Portal Papá / Tutor • $50/Clase'}
                {activeTab === 'portal_coach' && '👑 Portal Coach Master HQ • Combine'}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('club')}
              className="text-[10px] font-mono font-bold text-[#d1fe17] hover:underline cursor-pointer"
            >
              ← Cancha PWA
            </button>
          </div>
        )}

        {/* TAB 1: CLUB / PERFIL (MODO FREE) */}
        {activeTab === 'club' && (
          <ClubModule
            players={store.players}
            activeDivision={store.activeDivision}
            onAddPlayer={store.addPlayer}
            onSaveAttendance={store.saveAttendance}
            onLaunchShootingSession={() => setActiveTab('asistencia')}
          />
        )}

        {/* TAB 2: DUELA & ASISTENCIA (MODO FREE) */}
        {activeTab === 'asistencia' && (
          <CanchaModule
            players={store.filteredPlayers}
            onRecordSession={store.recordShootingSession}
            onOpenPlayerProfile={() => setActiveTab('club')}
          />
        )}

        {/* TAB 3: FÍSICO, PROGRESIÓN, READINESS & COMBINE */}
        {activeTab === 'fisico' && (
          <FisicoProgressionModule
            activePlayer={store.activePlayer}
          />
        )}

        {/* TAB 4: PIZARRA & PLAYBOOK OFICIAL (MODO FREE) */}
        {activeTab === 'pizarra' && (
          <PizarraTacticalModule />
        )}

        {/* TAB 5: ENTRENOS BASE & DRILLS INTERVALOS (MODO FREE) */}
        {activeTab === 'entrenos' && (
          <EntrenosModule
            players={store.filteredPlayers}
            activeDivision={store.activeDivision}
          />
        )}

        {/* TAB 6: ALPHA LAB PRO */}
        {activeTab === 'alphalab' && (
          <AlphaLabProModule />
        )}

        {/* TAB 7: COACH PRO BILLING & ACTIVATION PANEL */}
        {activeTab === 'pagos_pro' && (
          <ProSubscriptionPanel athletes={store.players} />
        )}

        {/* PORTAL 1: ALUMNO FREE */}
        {activeTab === 'portal_alumno' && (
          <AlumnoFreePortal />
        )}

        {/* PORTAL 2: ALUMNO ALPHA PRO */}
        {activeTab === 'portal_alumno_pro' && (
          <AlumnoAlphaProPortal />
        )}

        {/* PORTAL 3: PAPÁ / TUTOR */}
        {activeTab === 'portal_tutor' && (
          <PapaTutorPortal />
        )}

        {/* PORTAL 4: COACH MASTER HQ */}
        {activeTab === 'portal_coach' && (
          <CoachMasterHQPortal />
        )}
      </main>

      {/* 3.5. PROMPT DE INSTALACIÓN PWA */}
      <PWAInstallPrompt />

      {/* 3.6. MODAL DE AUTENTICACIÓN / ACCESO AL BUNKER */}
      <AuthPortal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(u) => {
          setRoleToast(`¡Bienvenido ${u.full_name || u.email}! Sesión iniciada.`);
          setTimeout(() => setRoleToast(null), 3000);
        }}
      />

      {/* 4. BARRA DE NAVEGACIÓN INFERIOR (5 PESTAÑAS) */}
      <BottomNav
        activeTab={(['club', 'asistencia', 'fisico', 'pizarra', 'alphalab'].includes(activeTab) ? activeTab : 'club') as MainTabType}
        onChangeTab={(t) => setActiveTab(t)}
      />

      {/* 5. FULL-WIDTH ROLE SWITCHER BOTTOM SHEET MODAL (z-[9999]) */}
      <BunkerBottomSheet
        isOpen={isBunkerModalOpen}
        onClose={() => setIsBunkerModalOpen(false)}
        activePortal={activeRole}
        onSelectPortal={handleRoleSelect}
      />
    </div>
  );
}
