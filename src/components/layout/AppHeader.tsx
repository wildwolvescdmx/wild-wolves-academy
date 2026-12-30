'use client';

import React from 'react';
import { 
  Menu, 
  ShieldAlert, 
  Sparkles, 
  ChevronDown,
  Crown,
  GraduationCap,
  Users
} from 'lucide-react';
import FenrirVoiceStatus from './FenrirVoiceStatus';
import ModoSolExteriorToggle from './ModoSolExteriorToggle';
import { PortalType } from './BunkerBottomSheet';

interface AppHeaderProps {
  onOpenDrawer: () => void;
  onOpenBunkerSheet: () => void;
  activePortalTitle?: string;
  activeRole?: PortalType;
  isPro?: boolean;
}

export default function AppHeader({
  onOpenDrawer,
  onOpenBunkerSheet,
  activePortalTitle,
  activeRole = 'coach_master',
  isPro = false,
}: AppHeaderProps) {
  // Label for active role in mobile header
  const getRolePillLabel = () => {
    switch (activeRole) {
      case 'coach_master':
        return { label: 'Coach', icon: Crown, color: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10' };
      case 'alumno_pro':
        return { label: 'Alpha Pro', icon: Sparkles, color: 'text-amber-300 border-amber-500/40 bg-amber-500/10' };
      case 'alumno_free':
        return { label: 'Alumno Demo', icon: GraduationCap, color: 'text-zinc-300 border-zinc-700 bg-zinc-800/80' };
      case 'tutor':
        return { label: 'Padre Demo', icon: Users, color: 'text-sky-300 border-sky-500/40 bg-sky-500/10' };
      default:
        return { label: 'Rol', icon: ShieldAlert, color: 'text-zinc-300 border-zinc-700 bg-zinc-800' };
    }
  };

  const roleInfo = getRolePillLabel();
  const RoleIcon = roleInfo.icon;

  return (
    <header className="sticky top-0 z-40 h-14 w-full bg-[#09090b]/95 backdrop-blur-md border-b border-[#27272a] px-3 select-none">
      <div className="max-w-md mx-auto h-full flex items-center justify-between gap-1.5">
        {/* Left: Visible ≡ Hamburger Button & Club Brand */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            className="w-9 h-9 rounded-xl bg-[#18181b] border border-[#27272a] text-zinc-200 hover:text-white hover:bg-zinc-800 flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer"
            aria-label="Abrir menú de navegación"
            title="Abrir menú"
          >
            <Menu className="w-5 h-5 text-[#d1fe17]" />
          </button>

          {/* Logo & Academy Name */}
          <div className="min-w-0 flex items-center gap-1.5 cursor-pointer" onClick={onOpenBunkerSheet}>
            <div className="w-7 h-7 rounded-lg bg-[#d1fe17] flex items-center justify-center text-black font-black font-mono text-xs shadow-[0_0_10px_rgba(209,254,23,0.3)] shrink-0">
              WW
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-black uppercase tracking-tight text-white leading-none truncate">
                  WILD WOLVES
                </span>
                <span className="text-[7px] font-mono px-1 py-0.2 rounded bg-[#27272a] text-[#d1fe17] font-bold shrink-0">
                  CDMX
                </span>
              </div>
              <span className="text-[8px] text-zinc-400 font-mono tracking-tighter truncate block leading-tight">
                {activePortalTitle || 'Carmen Serdán // OS'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Always-Visible Compact Role Pill + FENRIR + Modo Sol */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Integrated FENRIR • VOZ pill */}
          <FenrirVoiceStatus compact />

          {/* Modo Sol Exterior Toggle */}
          <ModoSolExteriorToggle compact />

          {/* ALWAYS-VISIBLE ROLE SWITCHER PILL (Zero clipping at 375px) */}
          <button
            type="button"
            onClick={onOpenBunkerSheet}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-bold transition border cursor-pointer active:scale-95 ${roleInfo.color}`}
            title="Cambiar Rol de Usuario (Coach / Alumno / Tutor)"
          >
            <RoleIcon className="w-3.5 h-3.5" />
            <span className="truncate max-w-[80px]">{roleInfo.label}</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>
    </header>
  );
}
