'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  X, 
  LayoutDashboard, 
  Crosshair, 
  Flame, 
  Calendar, 
  Trophy, 
  Users, 
  DollarSign, 
  ShieldCheck, 
  Volume2, 
  Mic, 
  MicOff, 
  ChevronRight,
  LogOut,
  Sparkles
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserRole?: string;
  currentUserEmail?: string;
}

export default function MobileDrawer({
  isOpen,
  onClose,
  currentUserRole = '',
  currentUserEmail = ''
}: MobileDrawerProps) {
  const pathname = usePathname();
  const [fenrirListening, setFenrirListening] = useState(false);
  const [fenrirStatus, setFenrirStatus] = useState('Fenrir IA Listo');

  // Cerrar drawer al cambiar de ruta
  useEffect(() => {
    onClose();
  }, [pathname]);

  // Prevenir scroll en body cuando el drawer esté abierto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const isOwner = currentUserEmail === 'wildwolvescdmx@gmail.com';

  const menuSections = [
    {
      id: 'panel_central',
      label: 'Panel Central',
      sublabel: 'Resumen & KPIs',
      href: '/pwa',
      icon: LayoutDashboard,
      badge: 'PRO',
      highlight: false
    },
    {
      id: 'estudio_tiro',
      label: 'Estudio de Tiro IA',
      sublabel: 'Cámara + Calibración + Makes/Miss',
      href: '/pwa?tab=cancha',
      icon: Crosshair,
      badge: 'IA 3D',
      highlight: true
    },
    {
      id: 'mapa_calor',
      label: 'Mapa de Calor 14 Zonas',
      sublabel: 'Statastic & Hooper AI Analytics',
      href: '/pwa?tab=cancha',
      icon: Flame,
      badge: 'FIBA',
      highlight: false
    },
    {
      id: 'duela_asistencia',
      label: 'Duela & Asistencia',
      sublabel: 'Pase 1-Tap & Entrenos/Agilidad',
      href: '/pwa?tab=entrenos',
      icon: Calendar,
      badge: '1-TAP',
      highlight: false
    },
    {
      id: 'torneos_pizarra',
      label: 'Torneos & Pizarra',
      sublabel: 'Live Ticker & Tablas Competize',
      href: '/pwa?tab=partidos',
      icon: Trophy,
      badge: 'VIVO',
      highlight: false
    },
    {
      id: 'roster_finanzas',
      label: 'Roster & Finanzas',
      sublabel: 'Atletas, Familias & Arqueo',
      href: '/pwa?tab=club',
      icon: Users,
      badge: 'CLUB',
      highlight: false
    },
  ];

  const adminShortcuts = [
    {
      label: 'Búnker SuperAdmin HQ',
      href: '/master-bunker-hq',
      icon: ShieldCheck,
      visible: isOwner
    },
    {
      label: 'Portal Coach en Duela',
      href: '/dashboard-coach',
      icon: Users,
      visible: isOwner || currentUserRole === 'coach' || currentUserRole === 'superadmin'
    },
    {
      label: 'Portal Atleta',
      href: '/dashboard-student',
      icon: Users,
      visible: isOwner || currentUserRole === 'student'
    }
  ];

  const handleGlobalSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ww_user_role');
      localStorage.removeItem('ww_user_email');
      document.cookie = 'user_role=; path=/; max-age=0';
      document.cookie = 'user_email=; path=/; max-age=0';
      window.location.href = '/login';
    }
  };

  const toggleFenrirQuick = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (!fenrirListening) {
        setFenrirListening(true);
        setFenrirStatus('Escuchando orden...');
        const utter = new SpeechSynthesisUtterance('Sistemas listos en duela, Coach.');
        utter.lang = 'es-MX';
        window.speechSynthesis.speak(utter);
        setTimeout(() => {
          setFenrirListening(false);
          setFenrirStatus('Fenrir IA Listo');
        }, 3000);
      } else {
        window.speechSynthesis.cancel();
        setFenrirListening(false);
        setFenrirStatus('Fenrir IA Listo');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex">
      {/* Backdrop oscuro translúcido */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      />

      {/* Drawer Lateral Izquierdo */}
      <div className="relative w-[280px] max-w-[82vw] h-full bg-[#0c0f17] border-r border-[#27272a] shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200 font-sans select-none text-zinc-100">
        
        {/* Cabecera del Drawer con Branding & Botón Cerrar */}
        <div className="p-4 border-b border-[#27272a] flex items-center justify-between bg-[#121622]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#d1fe17] text-black font-black font-mono text-sm flex items-center justify-center shadow-[0_0_12px_rgba(209,254,23,0.4)]">
              WW
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-tight text-white block leading-none">
                Wild Wolves <span className="text-[#d1fe17]">CDMX</span>
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">
                Carmen Serdán OS
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#181d2c] hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
            aria-label="Cerrar navegación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* FENRIR • VOZ INTEGRADO DE FORMA LIMPIA EN EL DRAWER */}
        <div className="p-3 bg-[#101420] border-b border-[#27272a]">
          <div className="flex items-center justify-between bg-[#07090f] border border-orange-500/40 p-2.5 rounded-2xl">
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-full overflow-hidden border border-orange-400 shrink-0">
                <img src="/assets/fenrir/avatar.webp" alt="Fenrir" className="w-full h-full object-cover" />
                <span className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-black ${
                  fenrirListening ? 'bg-cyan-400 animate-ping' : 'bg-emerald-400'
                }`} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-orange-400 block leading-tight">
                  FENRIR • COPILOTO
                </span>
                <span className="text-[9px] text-zinc-400 font-mono">
                  {fenrirStatus}
                </span>
              </div>
            </div>

            <button
              onClick={toggleFenrirQuick}
              className={`p-2 rounded-xl transition ${
                fenrirListening
                  ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/50 animate-pulse'
                  : 'bg-orange-600 hover:bg-orange-500 text-white'
              }`}
              title="Activar Fenrir por voz"
            >
              {fenrirListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* LISTA PRINCIPAL DE LOS 6 MÓDULOS DEPORTIVOS */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-none">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 px-2 block pt-1">
            Módulos de Rendimiento
          </span>

          {menuSections.map((item) => {
            const Icon = item.icon;
            const isMatch = pathname === item.href || (item.href.startsWith('/pwa') && pathname === '/pwa');

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onClose}
                className={`w-full p-2.5 rounded-xl flex items-center justify-between text-left transition group ${
                  item.highlight
                    ? 'bg-[#d1fe17]/10 hover:bg-[#d1fe17]/20 border border-[#d1fe17]/30 text-white'
                    : isMatch
                    ? 'bg-[#181d2c] text-white border border-[#27272a]'
                    : 'hover:bg-[#141926] text-zinc-300 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded-lg ${
                    item.highlight 
                      ? 'bg-[#d1fe17] text-black' 
                      : 'bg-[#181d2c] text-[#d1fe17]'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold block leading-tight">
                      {item.label}
                    </span>
                    <span className="text-[9px] text-zinc-500 font-mono tracking-tight block">
                      {item.sublabel}
                    </span>
                  </div>
                </div>

                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full font-bold ${
                  item.highlight
                    ? 'bg-[#d1fe17] text-black'
                    : 'bg-[#27272a] text-zinc-400'
                }`}>
                  {item.badge}
                </span>
              </Link>
            );
          })}

          {/* ATAJOS ADMINISTRATIVOS */}
          <div className="pt-3 border-t border-[#27272a] space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 px-2 block">
              Accesos de Control
            </span>
            {adminShortcuts.filter(s => s.visible).map((shortcut) => {
              const Icon = shortcut.icon;
              return (
                <Link
                  key={shortcut.href}
                  href={shortcut.href}
                  onClick={onClose}
                  className="w-full p-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-[#141926] flex items-center justify-between transition"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-orange-400" />
                    <span>{shortcut.label}</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* PIE DEL DRAWER: SESIÓN & SALIDA */}
        <div className="p-3 border-t border-[#27272a] bg-[#090b12]">
          {currentUserEmail ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono px-1">
                <span className="text-zinc-400 truncate max-w-[170px]">
                  {currentUserEmail}
                </span>
                <span className="text-[9px] text-[#d1fe17] font-bold">
                  {currentUserRole || 'USUARIO'}
                </span>
              </div>
              <button
                onClick={handleGlobalSignOut}
                className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              className="w-full py-2.5 px-3 rounded-xl bg-[#d1fe17] hover:bg-[#bcf00e] text-black font-extrabold text-xs flex items-center justify-center gap-2 transition shadow-md"
            >
              <span>Iniciar Sesión en el Club</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
