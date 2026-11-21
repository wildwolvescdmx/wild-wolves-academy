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
  PlusCircle, 
  CheckCircle2, 
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { Division, PlayerProfile } from './types/wildwolves';
import { useWildWolvesStore } from './store/useWildWolvesStore';
import BottomNav, { MainTabType } from './components/BottomNav';
import CanchaModule from './modules/cancha/CanchaModule';
import EntrenosModule from './modules/entrenos/EntrenosModule';
import PartidosModule from './modules/partidos/PartidosModule';
import ClubModule from './modules/club/ClubModule';

export default function WildWolvesPWAApp() {
  const store = useWildWolvesStore();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<MainTabType>('club');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'cancha' || tabParam === 'entrenos' || tabParam === 'partidos' || tabParam === 'club') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const divisions: (Division | 'Todas')[] = ['Todas', 'Juvenil', 'Varonil', 'Femenil'];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans pb-16 antialiased selection:bg-[#d1fe17] selection:text-black">
      {/* 1. TOP HEADER BRANDING & DIVISIÓN ACTIVA */}
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-xl border-b border-[#27272a] px-4 py-3 select-none">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#d1fe17] flex items-center justify-center text-black font-black font-mono text-sm shadow-[0_0_15px_rgba(209,254,23,0.4)]">
              WW
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-sm font-black uppercase tracking-tight text-white leading-none">
                  WILD WOLVES <span className="text-[#d1fe17]">CDMX</span>
                </h1>
                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#27272a] text-[#d1fe17] font-bold">
                  OFFLINE PWA
                </span>
              </div>
              <span className="text-[10px] text-zinc-400 font-mono tracking-tighter">
                Deportivo Carmen Serdán // Alto Rendimiento
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#d1fe17] animate-ping" />
            <span className="text-[10px] font-mono text-[#d1fe17] font-bold">
              SINCRONIZADO
            </span>
          </div>
        </div>

        {/* SELECTOR DE DIVISIÓN ACTIVA */}
        <div className="max-w-md mx-auto mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
          {divisions.map((div) => (
            <button
              key={div}
              onClick={() => store.setActiveDivision(div)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition whitespace-nowrap min-h-[32px] ${
                store.activeDivision === div
                  ? 'bg-[#d1fe17] text-black shadow-[0_0_10px_rgba(209,254,23,0.3)]'
                  : 'bg-[#121215] text-zinc-400 border border-[#27272a] hover:text-white'
              }`}
            >
              {div === 'Todas' ? 'Todas las Divisiones' : `División ${div}`}
            </button>
          ))}
        </div>
      </header>

      {/* 2. BENTO KPIS GLOBALES (RESUMEN WILD WOLVES) */}
      <section className="max-w-md mx-auto px-4 pt-4 pb-2">
        <div className="grid grid-cols-2 gap-2.5">
          {/* KPI 1: Jugadores Activos */}
          <div className="bg-[#121215] border border-[#27272a] p-3.5 rounded-2xl shadow-lg relative overflow-hidden group">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[10px] font-mono uppercase tracking-wider">Jugadores Activos</span>
              <Users className="w-3.5 h-3.5 text-[#d1fe17]" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-white font-mono tabular-nums">
                {store.kpi.totalActivePlayers}
              </span>
              <span className="text-[10px] font-mono text-[#d1fe17]">Atletas</span>
            </div>
            <span className="text-[9px] text-zinc-500 font-mono block mt-0.5">
              Plantilla Carmen Serdán
            </span>
          </div>

          {/* KPI 2: Efectividad Global TC% */}
          <div className="bg-[#121215] border border-[#27272a] p-3.5 rounded-2xl shadow-lg relative overflow-hidden group">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[10px] font-mono uppercase tracking-wider">Efectividad Global</span>
              <Target className="w-3.5 h-3.5 text-[#d1fe17]" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-[#d1fe17] font-mono tabular-nums">
                {store.kpi.globalFgPct}%
              </span>
              <span className="text-[10px] font-mono text-zinc-400">TC %</span>
            </div>
            <span className="text-[9px] text-zinc-500 font-mono block mt-0.5">
              14 Zonas FIBA Totales
            </span>
          </div>

          {/* KPI 3: Tiros Hoy */}
          <div className="bg-[#121215] border border-[#27272a] p-3.5 rounded-2xl shadow-lg relative overflow-hidden group">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[10px] font-mono uppercase tracking-wider">Tiros Registrados</span>
              <Flame className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-white font-mono tabular-nums">
                {store.kpi.shotsRecordedToday}
              </span>
              <span className="text-[10px] font-mono text-zinc-400">Lanzamientos</span>
            </div>
            <span className="text-[9px] text-zinc-500 font-mono block mt-0.5">
              Sesión de Duela Hoy
            </span>
          </div>

          {/* KPI 4: Asistencia Semanal */}
          <div className="bg-[#121215] border border-[#27272a] p-3.5 rounded-2xl shadow-lg relative overflow-hidden group">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[10px] font-mono uppercase tracking-wider">Asistencia Semanal</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-emerald-400 font-mono tabular-nums">
                {store.kpi.weeklyAttendancePct}%
              </span>
              <span className="text-[10px] font-mono text-zinc-400">Puntual</span>
            </div>
            <span className="text-[9px] text-zinc-500 font-mono block mt-0.5">
              Pase de Lista Activo
            </span>
          </div>
        </div>

        {/* ACCIONES RÁPIDAS COURT-SIDE */}
        <div className="grid grid-cols-2 gap-2 mt-2.5">
          <button
            onClick={() => setActiveTab('cancha')}
            className="p-2.5 bg-[#121215] hover:bg-[#18181d] border border-[#27272a] hover:border-[#d1fe17]/50 rounded-xl flex items-center justify-between text-left transition min-h-[44px]"
          >
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#d1fe17]" />
              <div>
                <span className="text-xs font-bold text-white block leading-none">Lanzar Sesión Tiro</span>
                <span className="text-[9px] text-zinc-500 font-mono">14 Zonas + Visión IA</span>
              </div>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
          </button>

          <button
            onClick={() => setActiveTab('club')}
            className="p-2.5 bg-[#121215] hover:bg-[#18181d] border border-[#27272a] hover:border-[#d1fe17]/50 rounded-xl flex items-center justify-between text-left transition min-h-[44px]"
          >
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#d1fe17]" />
              <div>
                <span className="text-xs font-bold text-white block leading-none">Pase de Lista</span>
                <span className="text-[9px] text-zinc-500 font-mono">Asistencia 1-Tap</span>
              </div>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
          </button>
        </div>
      </section>

      {/* 3. CONTENIDO DEL MÓDULO ACTIVO */}
      <main className="max-w-md mx-auto px-4 pt-3">
        {activeTab === 'cancha' && (
          <CanchaModule
            players={store.filteredPlayers}
            onRecordSession={store.recordShootingSession}
            onOpenPlayerProfile={() => setActiveTab('club')}
          />
        )}

        {activeTab === 'entrenos' && (
          <EntrenosModule
            players={store.filteredPlayers}
            activeDivision={store.activeDivision}
          />
        )}

        {activeTab === 'partidos' && (
          <PartidosModule
            players={store.players}
            activeDivision={store.activeDivision}
            standings={store.standings}
            onSaveMatchStats={store.recordMatchStatsToPlayers}
          />
        )}

        {activeTab === 'club' && (
          <ClubModule
            players={store.players}
            activeDivision={store.activeDivision}
            onAddPlayer={store.addPlayer}
            onSaveAttendance={store.saveAttendance}
            onLaunchShootingSession={() => setActiveTab('cancha')}
          />
        )}
      </main>

      {/* 4. BARRA DE NAVEGACIÓN INFERIOR COURT-SIDE */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
      />
    </div>
  );
}
