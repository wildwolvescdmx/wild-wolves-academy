'use client';

import React from 'react';
import { 
  X, 
  Users, 
  Target, 
  Layers, 
  Dumbbell, 
  Sparkles, 
  Activity, 
  Video, 
  Crosshair, 
  Brain, 
  Crown, 
  GraduationCap, 
  HeartHandshake, 
  ShieldAlert, 
  ChevronRight,
  Sun,
  Flame,
  Award
} from 'lucide-react';
import FenrirVoiceStatus from './FenrirVoiceStatus';
import ModoSolExteriorToggle from './ModoSolExteriorToggle';
import { PortalType } from './BunkerBottomSheet';
import { ENABLE_TOURNAMENTS } from '../../config/features';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeNavId: string;
  onNavigate: (navId: string) => void;
  onOpenBunkerSheet: () => void;
  isPro?: boolean;
}

export default function NavigationDrawer({
  isOpen,
  onClose,
  activeNavId,
  onNavigate,
  onOpenBunkerSheet,
  isPro = false,
}: NavigationDrawerProps) {
  if (!isOpen) return null;

  const handleItemClick = (id: string) => {
    onNavigate(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex select-none">
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-Over Drawer Container (w-[280px] max-w-[82vw]) */}
      <div className="relative w-[280px] max-w-[82vw] h-full bg-[#0d0e12] border-r border-[#27272a] shadow-2xl flex flex-col z-10 overflow-hidden">
        {/* Drawer Header */}
        <div className="p-4 border-b border-[#27272a] bg-[#121216] flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#d1fe17] text-black font-black font-mono text-sm flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(209,254,23,0.3)]">
              WW
            </div>
            <div className="min-w-0">
              <h2 className="text-xs font-black uppercase text-white tracking-tight truncate">
                WILD WOLVES <span className="text-[#d1fe17]">CDMX</span>
              </h2>
              <span className="text-[9px] text-zinc-400 font-mono tracking-tighter truncate block">
                Carmen Serdán • PWA
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-xl bg-[#18181b] border border-[#27272a] text-zinc-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-none">
          {/* SECTION 1: CLUB WILD WOLVES (FREE) */}
          <div>
            <div className="px-2 pb-1.5 flex items-center justify-between">
              <span className="text-[9px] font-mono uppercase tracking-wider text-[#d1fe17] font-black">
                CLUB WILD WOLVES (FREE)
              </span>
              <span className="text-[8px] font-mono px-1 rounded bg-zinc-800 text-zinc-400">
                BASE
              </span>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleItemClick('club')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'club'
                    ? 'bg-[#1e1e24] text-[#d1fe17] border border-[#d1fe17]/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Users className="w-4 h-4 shrink-0 text-[#d1fe17]" />
                <span className="truncate">Roster & Perfiles</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('asistencia')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'asistencia'
                    ? 'bg-[#1e1e24] text-[#d1fe17] border border-[#d1fe17]/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Target className="w-4 h-4 shrink-0 text-emerald-400" />
                <span className="truncate">Duela & Tiros (14 Zonas)</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('pizarra')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'pizarra'
                    ? 'bg-[#1e1e24] text-[#d1fe17] border border-[#d1fe17]/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0 text-amber-400" />
                <span className="truncate">Pizarra Táctica & Scrimmage</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('entrenos')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'entrenos'
                    ? 'bg-[#1e1e24] text-[#d1fe17] border border-[#d1fe17]/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Dumbbell className="w-4 h-4 shrink-0 text-cyan-400" />
                <span className="truncate">Entrenos & Salto Cuerda</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('portal_alumno_free')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'portal_alumno_free'
                    ? 'bg-[#1e1e24] text-[#d1fe17] border border-[#d1fe17]/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0 text-lime-400" />
                <span className="truncate">Portal Alumno Free</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('portal_tutor')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'portal_tutor'
                    ? 'bg-[#1e1e24] text-[#d1fe17] border border-[#d1fe17]/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <HeartHandshake className="w-4 h-4 shrink-0 text-sky-400" />
                <span className="truncate">Portal Papá / Tutor ($50)</span>
              </button>
            </div>
          </div>

          {/* SECTION 2: 🐺 ALPHA LAB PRO (PAGO) */}
          <div className="pt-2 border-t border-[#27272a]/70">
            <div className="px-2 pb-1.5 flex items-center justify-between">
              <span className="text-[9px] font-mono uppercase tracking-wider text-amber-400 font-black flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                🐺 ALPHA LAB PRO (PAGO)
              </span>
              <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                PRO
              </span>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleItemClick('portal_alumno_pro')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'portal_alumno_pro'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Activity className="w-4 h-4 shrink-0 text-amber-400" />
                <span className="truncate">Telemetría eFG% & 14 Zonas</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('alphalab_camara')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'alphalab_camara'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Video className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="truncate">Slow-Mo Shot Replay 0.5x</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('alphalab_idolos')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'alphalab_idolos'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Crosshair className="w-4 h-4 shrink-0 text-purple-400" />
                <span className="truncate">Comparativa Ídolos NBA</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('alphalab_plan')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'alphalab_plan'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Brain className="w-4 h-4 shrink-0 text-emerald-400" />
                <span className="truncate">Plan Adaptativo Pure Sweat</span>
              </button>

              <button
                type="button"
                onClick={() => handleItemClick('portal_coach_master')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition text-left ${
                  activeNavId === 'portal_coach_master'
                    ? 'bg-amber-500/10 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-zinc-300 hover:bg-[#15161b] hover:text-white'
                }`}
              >
                <Crown className="w-4 h-4 shrink-0 text-amber-300" />
                <span className="truncate">Master Bunker HQ (Coach)</span>
              </button>
            </div>
          </div>

          {/* FENRIR • VOZ Integrated Section (Zero floating widgets!) */}
          <div className="pt-2 border-t border-[#27272a]">
            <FenrirVoiceStatus />
          </div>

          {/* Modo Sol Exterior Toggle */}
          <div>
            <ModoSolExteriorToggle />
          </div>

          {/* Búnker RBAC Switcher quick button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBunkerSheet();
              }}
              className="w-full p-2.5 rounded-xl bg-gradient-to-r from-zinc-900 to-[#18181b] border border-[#27272a] hover:border-[#d1fe17] text-left flex items-center justify-between group transition"
            >
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#d1fe17]" />
                <span className="text-xs font-bold text-white group-hover:text-[#d1fe17] transition">
                  Abrir Búnker RBAC
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition" />
            </button>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="p-3 border-t border-[#27272a] bg-[#121216] text-center">
          <p className="text-[9px] font-mono text-zinc-500">
            Wild Wolves Academy OS • Sede Carmen Serdán
          </p>
        </div>
      </div>
    </div>
  );
}
