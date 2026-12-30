"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { HoopStore } from "@/lib/store";
import { 
  Sparkles, 
  ShieldAlert, 
  UserCheck, 
  Users, 
  ChevronDown, 
  ArrowRight,
  Eye,
  Check,
  Crown,
  Dumbbell,
  HeartHandshake
} from "lucide-react";
import { useSubscriptionTier } from "@/hooks/useSubscriptionTier";

export type WWAppRole = "student_free" | "student_pro" | "guardian" | "coach_master";

interface DemoRoleSwitcherProps {
  currentRole?: string;
  variant?: "floating" | "inline" | "header";
}

export default function DemoRoleSwitcher({
  currentRole = "coach_master",
  variant = "floating"
}: DemoRoleSwitcherProps) {
  const router = useRouter();
  const { setMode } = useSubscriptionTier();
  const [isOpen, setIsOpen] = useState(false);
  const [activeRole, setActiveRole] = useState<WWAppRole>("coach_master");
  const [switching, setSwitching] = useState(false);

  // Inicializar estado del rol actual
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedRole = localStorage.getItem("ww_user_role");
      const storedMode = localStorage.getItem("ww_demo_subscription_mode");
      if (storedRole === "student") {
        setActiveRole(storedMode === "pro" ? "student_pro" : "student_free");
      } else if (storedRole === "guardian" || storedRole === "parent") {
        setActiveRole("guardian");
      } else {
        setActiveRole("coach_master");
      }
    }
  }, []);

  const rolesConfig: {
    id: WWAppRole;
    label: string;
    sublabel: string;
    description: string;
    icon: string;
    badgeText: string;
    badgeColor: string;
    targetPath: string;
    email: string;
    name: string;
    isPro: boolean;
    appRole: string;
  }[] = [
    {
      id: "student_free",
      label: "🏀 Alumno Free",
      sublabel: "Club Básico",
      description: "Mi Perfil, Duela & Tiro Manual 14 Zonas, Pizarra Base, Entrenos + 1 Prueba Free Alpha Lab.",
      icon: "🏀",
      badgeText: "FREE",
      badgeColor: "bg-zinc-800 text-zinc-300 border-zinc-700",
      targetPath: "/pwa?tab=club",
      email: "alumno.free@wildwolves.mx",
      name: "Mateo Hernández (Alumno Free)",
      isPro: false,
      appRole: "student"
    },
    {
      id: "student_pro",
      label: "🐺 Alumno Alpha Pro",
      sublabel: "Membresía Activa",
      description: "Acceso total desbloqueado: Visión IA por Cámara, Biomecánica 33 Puntos, Radar Pro y Plan Adaptativo.",
      icon: "⚡",
      badgeText: "PRO GOLD",
      badgeColor: "bg-gradient-to-r from-amber-400/20 to-[#d1fe17]/20 text-[#d1fe17] border-[#d1fe17]/40",
      targetPath: "/pwa?tab=alphalab",
      email: "alumno.pro@wildwolves.mx",
      name: "Santiago Morales (Lobo Pro)",
      isPro: true,
      appRole: "student"
    },
    {
      id: "guardian",
      label: "👨‍👩‍👦 Papá / Tutor",
      sublabel: "Portal Familiar",
      description: "Asistencias, control de colegiaturas, avisos de duela y Resumen Semanal IA de progreso.",
      icon: "🛡️",
      badgeText: "TUTOR",
      badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
      targetPath: "/dashboard-guardian",
      email: "tutor.carmen@wildwolves.mx",
      name: "Familia Hernández (Tutor)",
      isPro: false,
      appRole: "guardian"
    },
    {
      id: "coach_master",
      label: "👑 Coach / Master HQ",
      sublabel: "Dirección de Club",
      description: "Panel Búnker, pase de lista masivo 1-Tap, Pizarra interactiva, evaluación multi-atleta y finanzas.",
      icon: "👑",
      badgeText: "MASTER HQ",
      badgeColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
      targetPath: "/master-bunker-hq",
      email: "wildwolvescdmx@gmail.com",
      name: "Coach Ricardo (Director General)",
      isPro: true,
      appRole: "superadmin"
    }
  ];

  const handleSelectRole = (config: typeof rolesConfig[0]) => {
    setSwitching(true);
    setActiveRole(config.id);

    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("ww_demo_mode", "active");
        localStorage.setItem("ww_user_role", config.appRole);
        localStorage.setItem("ww_user_email", config.email);
        localStorage.setItem("ww_student_name", config.name);
        localStorage.setItem("ww_demo_subscription_mode", config.isPro ? "pro" : "free");

        document.cookie = `user_role=${config.appRole}; path=/; max-age=31536000; SameSite=Lax`;
        document.cookie = `user_email=${encodeURIComponent(config.email)}; path=/; max-age=31536000; SameSite=Lax`;

        // Notificar cambio de suscripción y autenticación
        setMode(config.isPro ? "pro" : "free");
        window.dispatchEvent(new Event("auth_changed"));
      }
    } catch (err) {
      console.warn("Aviso cambio rol:", err);
    }

    setTimeout(() => {
      setSwitching(false);
      setIsOpen(false);
      window.location.href = config.targetPath;
    }, 350);
  };

  const currentRoleConfig = rolesConfig.find((r) => r.id === activeRole) || rolesConfig[3];

  return (
    <>
      {/* Botón Disparador del Búnker en Navbar / Header */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-purple-900/60 to-indigo-900/60 border border-purple-500/40 text-purple-200 text-xs font-bold hover:brightness-125 transition cursor-pointer shadow-lg shadow-purple-950/40 shrink-0"
        title="Alternar Rol en Vivo"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse shrink-0" />
        <span className="font-extrabold text-white">Rol:</span>
        <span className="text-[10px] text-purple-300 font-normal truncate max-w-[90px]">
          {currentRoleConfig.sublabel}
        </span>
        <ChevronDown className="w-3 h-3 text-purple-300 shrink-0" />
      </button>

      {/* FULL-WIDTH RESPONSIVE BOTTOM SHEET MODAL (ZERO HORIZONTAL CLIPPING) */}
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          {/* Backdrop oscuro con desenfoque */}
          <div 
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity" 
          />

          {/* Modal / Bottom Sheet */}
          <div className="relative w-full sm:max-w-lg bg-[#121215] border-t sm:border border-[#27272a] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 space-y-3 font-sans text-white max-h-[88vh] overflow-y-auto">
            {/* Header del Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-[#27272a]">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  <Eye className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    Alternar Rol / Nivel de Acceso
                  </h3>
                  <p className="text-[10px] text-zinc-400 font-mono">
                    Wild Wolves CDMX • 4 Vistas Especializadas RBAC
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition cursor-pointer text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Lista de Roles como Tarjetas Full-Width Multilínea */}
            <div className="space-y-2.5 pt-1">
              {rolesConfig.map((r) => {
                const isSelected = activeRole === r.id;

                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRole(r)}
                    disabled={switching}
                    className={`w-full text-left p-3.5 rounded-2xl transition flex items-start gap-3 cursor-pointer border ${
                      isSelected
                        ? "bg-purple-600/20 border-purple-500/60 shadow-lg shadow-purple-950/50"
                        : "bg-[#09090b] border-[#27272a] hover:border-zinc-700 hover:bg-zinc-900/60"
                    }`}
                  >
                    <div className="text-2xl shrink-0 pt-0.5">{r.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-extrabold text-xs text-white tracking-tight">
                          {r.label}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-mono font-bold shrink-0 border ${r.badgeColor}`}>
                          {r.badgeText}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug whitespace-normal break-words">
                        {r.description}
                      </p>
                      {isSelected && (
                        <div className="mt-2 flex items-center gap-1 text-[10px] font-mono text-[#d1fe17] font-bold">
                          <Check className="w-3.5 h-3.5" />
                          <span>Vista Activa en esta Sesión</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 text-center">
              <span className="text-[9px] text-zinc-500 font-mono">
                Cambia en cualquier momento para auditar la experiencia de cada usuario
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
