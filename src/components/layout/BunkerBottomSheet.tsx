'use client';

import React, { useState } from 'react';
import { 
  X, 
  ShieldAlert, 
  Sparkles, 
  Users, 
  GraduationCap, 
  Crown, 
  ChevronRight, 
  CheckCircle2 
} from 'lucide-react';

export type PortalType = 'coach_master' | 'alumno_pro' | 'alumno_free' | 'tutor';

interface BunkerBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  activePortal: PortalType;
  onSelectPortal: (portal: PortalType) => void;
}

export default function BunkerBottomSheet({
  isOpen,
  onClose,
  activePortal,
  onSelectPortal,
}: BunkerBottomSheetProps) {
  if (!isOpen) return null;

  const roles: {
    id: PortalType;
    title: string;
    badge: string;
    badgeColor: string;
    description: string;
    icon: any;
    accentColor: string;
  }[] = [
    {
      id: 'coach_master',
      title: 'Coach / Master HQ',
      badge: 'HEAD COACH HQ',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      description: 'Control total del club, asistencia masiva 1-tap, pizarra táctica y selector de atletas.',
      icon: Crown,
      accentColor: 'text-emerald-400',
    },
    {
      id: 'alumno_pro',
      title: 'Alumno Alpha Pro',
      badge: 'ALPHA LAB PRO',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      description: 'Cámara IA ilimitada, Ventana Glass, física de tiro y niveles de progresión hasta Ultra Instinto.',
      icon: Sparkles,
      accentColor: 'text-amber-400',
    },
    {
      id: 'alumno_free',
      title: 'Alumno Demo (Free)',
      badge: 'CLUB FREE',
      badgeColor: 'bg-zinc-800 text-zinc-300 border-zinc-700',
      description: 'Vista gratuita del club, shot chart manual de 14 zonas y 1 prueba gratis de Cámara IA.',
      icon: GraduationCap,
      accentColor: 'text-[#d1fe17]',
    },
    {
      id: 'tutor',
      title: 'Padre Demo (Tutor)',
      badge: 'FAMILIA & TUTORES',
      badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
      description: 'Asistencia de su hijo, estado de cuotas de $50 MXN y resumen semanal de avance.',
      icon: Users,
      accentColor: 'text-sky-400',
    },
  ];

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/80 backdrop-blur-sm transition-opacity duration-300 select-none"
      onClick={onClose}
    >
      {/* Full-width fixed bottom sheet strictly never clipped */}
      <div
        className="fixed inset-x-0 bottom-0 z-[10000] w-full max-w-lg mx-auto bg-[#121215] border-t-2 border-[#d1fe17] rounded-t-3xl p-5 pb-8 shadow-[0_-10px_35px_rgba(0,0,0,0.9)] max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="w-12 h-1 bg-zinc-700 rounded-full mx-auto mb-3" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#27272a]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#d1fe17]/20 border border-[#d1fe17]/40 flex items-center justify-center text-[#d1fe17]">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase text-white tracking-tight flex items-center gap-1.5">
                Búnker Central <span className="text-[#d1fe17]">Cambiar Rol Móvil</span>
              </h2>
              <p className="text-[10px] text-zinc-400 font-mono">
                Wild Wolves CDMX • Deportivo Carmen Serdán
              </p>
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

        {/* Roles list */}
        <div className="space-y-2.5">
          {roles.map((p) => {
            const Icon = p.icon;
            const isSelected = activePortal === p.id;

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectPortal(p.id);
                  onClose();
                }}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 relative cursor-pointer ${
                  isSelected
                    ? 'bg-[#18181f] border-[#d1fe17] shadow-[0_0_15px_rgba(209,254,23,0.15)]'
                    : 'bg-[#09090b] border-[#27272a] hover:border-zinc-600 hover:bg-[#121215]'
                }`}
              >
                <div className={`p-2.5 rounded-xl bg-[#121215] border border-[#27272a] shrink-0 mt-0.5 ${p.accentColor}`}>
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-white">
                      {p.title}
                    </span>
                    <span className={`text-[8px] font-mono px-1.5 py-0.2 rounded border font-bold ${p.badgeColor}`}>
                      {p.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-400 mt-1 leading-snug">
                    {p.description}
                  </p>
                </div>

                {isSelected ? (
                  <CheckCircle2 className="w-5 h-5 text-[#d1fe17] shrink-0 mt-1" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-zinc-600 shrink-0 mt-2" />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Note */}
        <div className="mt-4 pt-3 border-t border-[#27272a] text-center">
          <p className="text-[9px] font-mono text-zinc-500">
            RBAC Seguro en Móvil • Cambio instantáneo sin recarga de página
          </p>
        </div>
      </div>
    </div>
  );
}
