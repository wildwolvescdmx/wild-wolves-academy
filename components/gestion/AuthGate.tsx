'use client';

import React, { useState } from 'react';
import { AlertTriangle, Lock, LogOut, ShieldAlert, Loader2 } from 'lucide-react';
import { AUTHORIZED_ADMIN_EMAIL } from '@/lib/gestion/constants';
import {
  clearLegacyGestionCookies,
  getGestionSupabaseClient,
  isGestionSupabaseConfigured,
} from '@/lib/gestion/supabase';
import { OfficialLogo, SedeBadges } from './BrandAssets';

interface AuthGateProps {
  status: 'loading' | 'unauthenticated' | 'unauthorized';
  userEmail?: string | null;
  authError?: string | null;
  onSignedOut?: () => void;
}

export function AuthGate({ status, userEmail, authError, onSignedOut }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLocalError(null);
    const supabase = getGestionSupabaseClient();
    if (!supabase) {
      setLocalError(
        'Faltan variables de entorno de Supabase (NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY).'
      );
      return;
    }

    setSigningIn(true);
    try {
      const origin = window.location.origin.replace(/\/+$/, '');
      const redirectTo = `${origin}/gestion/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        setLocalError(error.message);
        setSigningIn(false);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const supabase = getGestionSupabaseClient();
      if (supabase) await supabase.auth.signOut();
      clearLegacyGestionCookies();
      onSignedOut?.();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0F19] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle sports radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          background:
            'radial-gradient(circle at 18% 20%, rgba(0,216,255,0.18), transparent 42%), radial-gradient(circle at 82% 80%, rgba(255,107,0,0.16), transparent 44%), radial-gradient(circle at 50% 95%, rgba(230,0,126,0.14), transparent 40%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-white/15 bg-[#111827]/90 backdrop-blur-xl p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        {/* Official Identity */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-24 w-24 items-center justify-center rounded-2xl border border-[#00D8FF]/40 bg-[#0B0F19] p-2 shadow-[0_0_28px_rgba(0,216,255,0.22)]">
            <OfficialLogo
              name="lobo"
              className="h-20 w-20"
              imgClassName="h-20 w-20 object-contain"
            />
          </div>
          <OfficialLogo
            name="wordmark"
            className="h-24 max-w-[240px] text-2xl justify-center"
            imgClassName="h-24 w-auto max-w-[240px] object-contain"
          />
          <p className="mt-2 text-xs font-extrabold uppercase tracking-[0.2em] text-[#00D8FF]">
            Sistema Interno de Gestión
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <SedeBadges estadoRegion="CDMX / GAM" size="md" />
            <SedeBadges estadoRegion="EDOMEX" size="md" />
          </div>
        </div>

        <div className="my-6 h-px bg-white/10" />

        {status === 'loading' && (
          <div className="flex flex-col items-center py-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#00D8FF]" />
            <p className="mt-3 text-sm font-bold text-slate-200">
              Verificando sesión autorizada…
            </p>
          </div>
        )}

        {status === 'unauthenticated' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B0F19]/80 p-4 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                <Lock className="h-3.5 w-3.5" />
                Acceso exclusivo de administración
              </div>
              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                Inicia sesión con tu cuenta de Google autorizada para administrar sedes, alumnos,
                asistencias, tienda interna, finanzas y respaldos.
              </p>
            </div>

            {!isGestionSupabaseConfigured && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/60 bg-amber-500/15 p-3 text-xs text-amber-100">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  Configura <code>NEXT_PUBLIC_SUPABASE_URL</code> y{' '}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en tu archivo{' '}
                  <code>.env.local</code> o en Vercel para activar Google OAuth.
                </span>
              </div>
            )}

            {(authError || localError) && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E6007E]/60 bg-[#E6007E]/15 p-3 text-xs text-pink-100">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E6007E]" />
                <span>
                  {localError ||
                    authError ||
                    'No se pudo completar el inicio de sesión con Google. Verifica la URL de redirección en Supabase Auth e intenta nuevamente.'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={signingIn || !isGestionSupabaseConfigured}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl bg-white px-5 py-3.5 text-sm font-black text-[#0B0F19] shadow-lg hover:bg-slate-100 active:scale-[0.99] transition disabled:opacity-50 min-h-[52px]"
            >
              {signingIn ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#0B0F19]" />
              ) : (
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              <span>{signingIn ? 'Conectando con Google…' : 'Continuar con Google'}</span>
            </button>

            <p className="text-center text-[11px] font-medium text-slate-400">
              Protegido por Supabase Auth + RLS sin recursión
            </p>
          </div>
        )}

        {status === 'unauthorized' && (
          <div className="space-y-4 text-center">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E6007E]/60 bg-[#E6007E]/20 text-[#E6007E]">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-black text-white">
              Acceso restringido
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Iniciaste sesión como{' '}
              <span className="font-bold text-white break-all">{userEmail || 'correo no válido'}</span>
              . Este sistema interno está restringido únicamente a la cuenta autorizada (
              <span className="font-semibold text-[#00D8FF]">{AUTHORIZED_ADMIN_EMAIL}</span>).
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-sm font-black text-white hover:bg-white/20 transition min-h-[48px]"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              Cerrar sesión
            </button>
          </div>
        )}
      </div>

      <footer className="relative z-10 mt-6 text-center text-[11px] text-slate-400">
        EDEN Juventino Rosas (CDMX / GAM) · El Tenayo (EDOMEX)
      </footer>
    </div>
  );
}
