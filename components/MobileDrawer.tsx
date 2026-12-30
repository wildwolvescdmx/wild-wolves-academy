'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  X, 
  LayoutDashboard, 
  Crosshair, 
  Calendar, 
  Users, 
  ShieldCheck, 
  Volume2, 
  Mic, 
  MicOff, 
  ChevronRight, 
  LogOut, 
  Sparkles, 
  Layers, 
  Dumbbell, 
  HeartHandshake, 
  DollarSign,
  Flame
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { useSubscriptionTier } from '@/hooks/useSubscriptionTier';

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
  const { isPro } = useSubscriptionTier();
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

  const isOwner = currentUserEmail === 'wildwolvescdmx@gmail.com' || currentUserRole === 'superadmin' || currentUserRole === 'coach';
  const isGuardian = currentUserRole === 'guardian' || currentUserRole === 'parent';
  const isStudent = currentUserRole === 'student';

  // 1. SECCIONES FREE (CLUB WILD WOLVES)
  const freeClubSections = [
    {
      id: 'perfil_club',
      label: 'Mi Perfil & DNA',
      sublabel: 'Roster, Posición & Estadísticas',
      href: '/pwa?tab=club',
      icon: Users,
      badge: 'FREE'
    },
    {
      id: 'duela_asistencia',
      label: 'Duela & Asistencia',
      sublabel: 'Pase 1-Tap & Registro Manual',
      href: '/pwa?tab=asistencia',
      icon: Crosshair,
      badge: 'FREE'
    },
    {
      id: 'fisico_progression',
      label: 'Preparación Física & Combine',
      sublabel: '9 Tiers, Balística de Tiro & Readiness',
      href: '/pwa?tab=fisico',
      icon: Flame,
      badge: 'NUEVO'
    },
    {
      id: 'portal_alumno_free',
      label: 'Portal Alumno 14 Zonas',
      sublabel: 'Mapa de Calor & Drills de Cuerda',
      href: '/pwa?tab=portal_alumno',
      icon: Crosshair,
      badge: 'NUEVO'
    },
    {
      id: 'pizarra_tactica',
      label: 'Pizarra & Jugadas Base',
      sublabel: 'Playbook Oficial Animado & Scrimmage',
      href: '/pwa?tab=pizarra',
      icon: Layers,
      badge: 'ANIMADO'
    },
    {
      id: 'entrenos_base',
      label: 'Entrenos Base',
      sublabel: 'Fundamentos & Salto de Cuerda HIIT',
      href: '/pwa?tab=entrenos',
      icon: Dumbbell,
      badge: 'FREE'
    }
  ];

  // 2. SECCIONES DE PAGO (ALPHA LAB PRO)
  const proSections = [
    {
      id: 'alpha_lab_pro',
      label: '🐺 Alpha Lab Pro (Cámara IA)',
      sublabel: 'Visión IA, Biomecánica 33 Pts & Radar',
      href: '/pwa?tab=alphalab',
      icon: Sparkles,
      badge: isPro ? 'ACTIVO' : 'PRO',
      highlight: true
    },
    {
      id: 'portal_alumno_pro',
      label: '🐺 Portal Alumno Alpha Pro',
      sublabel: 'Telemetría eFG%, Slo-Mo & Ídolos',
      href: '/pwa?tab=portal_alumno_pro',
      icon: Sparkles,
      badge: 'PRO',
      highlight: true
    }
  ];

  // 3. VISTAS ESPECÍFICAS DE ROL
  const roleSpecificLinks = [
    {
      label: 'Portal Papá / Tutor ($50/Clase)',
      sublabel: 'Asistencia, Cuotas & WhatsApp',
      href: '/pwa?tab=portal_tutor',
      icon: HeartHandshake,
      visible: true
    },
    {
      label: 'Portal Coach Master HQ',
      sublabel: 'Combine Leaderboard & Pase Masivo',
      href: '/pwa?tab=portal_coach',
      icon: ShieldCheck,
      visible: isOwner
    },
    {
      label: 'Comando Master HQ',
      sublabel: 'Arqueo de Caja, Altas & Búnker',
      href: '/master-bunker-hq',
      icon: ShieldCheck,
      visible: isOwner
    },
    {
      label: 'Portal Coach en Duela',
      sublabel: 'Pase de Lista Masivo & Métricas',
      href: '/dashboard-coach',
      icon: Users,
      visible: isOwner
    }
  ];

  const handleGlobalSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('SignOut error:', e);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ww_user_role');
      localStorage.removeItem('ww_user_email');
      localStorage.removeItem('ww_student_name');
      localStorage.removeItem('ww_target_name');
      document.cookie = "user_role=; path=/; max-age=0";
      document.cookie = "user_email=; path=/; max-age=0";
      window.dispatchEvent(new Event('auth_changed'));
      window.location.href = '/login';
    }
  };

  const toggleFenrirVoice = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      setFenrirStatus('Voz no soportada');
      return;
    }

    if (fenrirListening) {
      setFenrirListening(false);
      setFenrirStatus('Fenrir IA Listo');
    } else {
      setFenrirListening(true);
      setFenrirStatus('Escuchando orden...');
      setTimeout(() => {
        setFenrirListening(false);
        setFenrirStatus('Listo para órdenes');
      }, 5000);
    }
  };

  return (
    <>
      {/* Backdrop oscuro */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-black/85 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      {/* Drawer deslizante desde la izquierda */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-[280px] max-w-[82vw] bg-[#0c0d10] border-r border-[#27272a] shadow-2xl flex flex-col transition-transform duration-300 ease-out font-sans ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Encabezado del Drawer */}
        <div className="p-3.5 border-b border-[#27272a] flex items-center justify-between bg-[#121215]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#d1fe17] flex items-center justify-center text-black font-black text-sm font-mono shadow-[0_0_12px_rgba(209,254,23,0.3)] shrink-0">
              WW
            </div>
            <div className="min-w-0">
              <span className="font-black text-xs uppercase tracking-tight text-white block leading-none truncate">
                Wild Wolves <span className="text-[#d1fe17]">CDMX</span>
              </span>
              <span className="text-[9px] font-mono text-zinc-400 block mt-0.5 truncate">
                Deportivo Carmen Serdán
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer text-xs font-bold shrink-0"
            aria-label="Cerrar menú lateral"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* FENRIR • ASISTENTE DE VOZ INTEGRADO EN EL DRAWER */}
        <div className="p-3 bg-[#121215] border-b border-[#27272a]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${fenrirListening ? 'bg-red-500 animate-ping' : 'bg-[#d1fe17]'}`} />
              <span className="text-xs font-black uppercase text-white tracking-wide">
                FENRIR • VOZ
              </span>
            </div>
            <span className="text-[9px] font-mono text-zinc-400">
              {fenrirStatus}
            </span>
          </div>

          <button
            onClick={toggleFenrirVoice}
            className={`w-full mt-2 py-1.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              fenrirListening
                ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
                : 'bg-[#09090b] text-zinc-300 border-[#27272a] hover:border-[#d1fe17]/40 hover:text-[#d1fe17]'
            }`}
          >
            {fenrirListening ? <Mic className="w-3.5 h-3.5 text-red-400" /> : <MicOff className="w-3.5 h-3.5" />}
            <span>{fenrirListening ? 'Grabando comando...' : 'Micrófono de Duela'}</span>
          </button>
        </div>

        {/* LISTA DE NAVEGACIÓN MODULAR RBAC */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* GRUPO 1: CLUB WILD WOLVES (FREE) */}
          <div className="space-y-1.5">
            <div className="px-2 pb-0.5">
              <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 font-extrabold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#d1fe17]" />
                Club Wild Wolves (Free)
              </span>
            </div>

            {freeClubSections.map((sec) => {
              const Icon = sec.icon;
              return (
                <Link
                  key={sec.id}
                  href={sec.href}
                  onClick={onClose}
                  className="group flex items-center justify-between p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-zinc-300 hover:border-zinc-700 hover:text-white transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1 rounded-lg bg-zinc-800 text-zinc-400 group-hover:text-[#d1fe17]">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold block truncate leading-tight">
                        {sec.label}
                      </span>
                      <span className="text-[8px] text-zinc-400 font-mono block truncate">
                        {sec.sublabel}
                      </span>
                    </div>
                  </div>
                  <span className="text-[8px] font-mono px-1.5 py-0.2 rounded bg-[#1e1e24] text-zinc-400 shrink-0">
                    {sec.badge}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* GRUPO 2: ALPHA LAB PRO (SECCIÓN DE PAGO) */}
          <div className="space-y-1.5 pt-1">
            <div className="px-2 pb-0.5">
              <span className="text-[9px] font-mono uppercase tracking-wider text-amber-400 font-extrabold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                🐺 Alpha Lab Pro (De Paga)
              </span>
            </div>

            {proSections.map((sec) => {
              const Icon = sec.icon;
              return (
                <Link
                  key={sec.id}
                  href={sec.href}
                  onClick={onClose}
                  className="group flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-amber-950/40 via-[#18181b] to-[#121215] border border-amber-500/40 text-amber-200 hover:brightness-110 transition cursor-pointer shadow-lg shadow-amber-950/20"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-amber-500/20 text-[#d1fe17]">
                      <Icon className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-black block truncate leading-tight text-white">
                        {sec.label}
                      </span>
                      <span className="text-[8px] text-amber-300/80 font-mono block truncate">
                        {sec.sublabel}
                      </span>
                    </div>
                  </div>
                  <span className="text-[8px] font-mono font-bold px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-[#d1fe17] text-black shrink-0">
                    {sec.badge}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* GRUPO 3: VISTAS PRIVILEGIADAS RBAC (TUTOR / COACH) */}
          {roleSpecificLinks.some(r => r.visible) && (
            <div className="space-y-1.5 pt-2 border-t border-[#27272a]/80">
              <div className="px-2 pb-0.5">
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 font-bold">
                  Accesos Especiales RBAC
                </span>
              </div>

              {roleSpecificLinks.filter(r => r.visible).map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onClose}
                    className="flex items-center justify-between p-2 rounded-xl bg-[#09090b] border border-[#27272a] text-zinc-400 hover:text-white transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-[#d1fe17] shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs font-bold block truncate text-zinc-200">
                          {link.label}
                        </span>
                        <span className="text-[8px] font-mono text-zinc-500 block truncate">
                          {link.sublabel}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </nav>

        {/* PIE DEL DRAWER */}
        <div className="p-3 border-t border-[#27272a] bg-[#121215]">
          {currentUserEmail ? (
            <button
              onClick={handleGlobalSignOut}
              className="w-full py-2 px-3 rounded-xl bg-zinc-900 hover:bg-rose-950/60 border border-zinc-800 hover:border-rose-500/40 text-xs font-bold text-zinc-300 hover:text-rose-300 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar Sesión</span>
            </button>
          ) : (
            <Link
              href="/login"
              onClick={onClose}
              className="w-full py-2 px-3 rounded-xl bg-[#d1fe17] text-black text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-lime-950/30 transition text-center"
            >
              <span>Ingresar al Club</span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
