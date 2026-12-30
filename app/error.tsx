'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, Home, ShieldAlert, LogIn, ChevronDown, Terminal, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [authEmail, setAuthEmail] = useState<string>('Verificando...');
  const [profileRole, setProfileRole] = useState<string>('Consultando...');
  const [loginUrl, setLoginUrl] = useState<string>('/login');

  useEffect(() => {
    console.error('Next.js Global Unhandled Client Exception:', error);

    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname + window.location.search;
      setLoginUrl(`/login?next=${encodeURIComponent(currentPath)}`);

      // 1. Diagnóstico de sesión activa
      supabase.auth.getUser().then(({ data, error: uErr }) => {
        if (data?.user) {
          const email = data.user.email || 'Email no disponible';
          setAuthEmail(email);

          // 2. Diagnóstico de rol en profiles
          supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle()
            .then(
              ({ data: p, error: pErr }) => {
                if (p?.role) {
                  setProfileRole(p.role);
                } else if (pErr) {
                  setProfileRole(`Error BD: ${pErr.code || pErr.message}`);
                } else {
                  setProfileRole('No encontrado en profiles');
                }
              },
              (pe: any) => {
                setProfileRole(`Excepción: ${pe?.message || pe}`);
              }
            );
        } else {
          setAuthEmail('Sin sesión activa');
          setProfileRole('N/A (No autenticado)');
        }
      }, (ue: any) => {
        setAuthEmail(`Error auth: ${ue?.message || ue}`);
        setProfileRole('No disponible');
      });
    }
  }, [error]);

  return (
    <div className="min-h-screen bg-[#07090e] text-zinc-100 flex flex-col justify-start items-center pt-8 pb-16 px-4 font-sans selection:bg-amber-500 selection:text-black">
      <div className="max-w-md w-full bg-[#0c101c] border border-amber-500/40 p-6 sm:p-8 rounded-3xl text-center shadow-2xl relative overflow-hidden mt-4">
        {/* Glow de fondo */}
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-orange-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* Emblema */}
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto mb-3 shadow-lg shadow-amber-500/10">
          <ShieldAlert className="w-7 h-7 animate-pulse" />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-mono uppercase tracking-widest font-bold mb-2">
          Sesión o Red en Calibración • Wild Wolves CDMX
        </span>

        <h2 className="text-lg sm:text-xl font-black uppercase text-white tracking-wide mb-2">
          Sesión no detectada o Conexión Interrumpida
        </h2>

        <p className="text-xs text-zinc-400 leading-relaxed mb-5">
          No se pudo sincronizar la telemetría de duela o la sesión de usuario expiró. Puedes reintentar la conexión segura o volver al inicio.
        </p>

        {/* CAJA DE DIAGNÓSTICO TÉCNICO EN VIVO */}
        <div className="mb-5 p-3 rounded-2xl bg-black/80 border border-zinc-800 text-left space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 pb-1 border-b border-zinc-800/80">
            <Terminal className="w-3.5 h-3.5" />
            <span>🔍 Diagnóstico Técnico en Tiempo Real</span>
          </div>
          <div className="text-[11px] font-mono space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Sesión Auth:</span>
              <span className="text-zinc-200 font-semibold truncate max-w-[220px]">{authEmail}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Rol en profiles:</span>
              <span className="text-emerald-400 font-semibold">{profileRole}</span>
            </div>
            {error?.message && (
              <div className="pt-1 border-t border-zinc-800/60">
                <span className="text-rose-400 font-bold text-[10px] block">Detalle exacto:</span>
                <p className="text-[10px] text-rose-300 break-words font-mono mt-0.5 line-clamp-3">
                  {error.message}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:brightness-110 text-white text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20 active:scale-95 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reintentar Conexión Segura</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href={loginUrl}
              className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/40 text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Iniciar Sesión</span>
            </Link>

            <Link
              href="/"
              className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Ir al Inicio</span>
            </Link>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-zinc-800/80 text-[10px] font-mono text-zinc-500">
          Deportivo Carmen Serdán • Sistema Operativo Wild Wolves
        </div>
      </div>
    </div>
  );
}
