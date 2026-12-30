'use client';

import React, { useState } from 'react';
import { 
  Lock, 
  Mail, 
  Key, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle,
  Sparkles,
  Users,
  ShieldCheck,
  X
} from 'lucide-react';
import { getSupabaseClient, isSupabaseConfigured } from '@/services/supabaseClient';

interface AuthPortalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess?: (user: any) => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'magic_link'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!isSupabaseConfigured) {
      // Mock local auth success
      setMessage({
        text: 'Autenticación local completada (Modo Local Activo).',
        type: 'success',
      });
      setTimeout(() => {
        if (onAuthSuccess) {
          onAuthSuccess({ email, full_name: fullName || 'Usuario Wild Wolves', role: 'coach' });
        }
        onClose();
      }, 1000);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoading(true);

    try {
      if (mode === 'magic_link') {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
        });
        if (error) throw error;
        setMessage({
          text: '¡Enlace mágico enviado! Revisa tu bandeja de entrada o spam.',
          type: 'success',
        });
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              role: 'athlete_free',
            },
          },
        });
        if (error) throw error;
        setMessage({
          text: 'Cuenta creada con éxito. Iniciando sesión...',
          type: 'success',
        });
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(data.user);
          onClose();
        }, 1200);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setMessage({
          text: '¡Sesión iniciada con éxito! Bienvenido al bunker.',
          type: 'success',
        });
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(data.user);
          onClose();
        }, 1000);
      }
    } catch (err: any) {
      setMessage({
        text: err?.message || 'Error de autenticación. Verifica tus credenciales.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 select-none">
      <div 
        className="fixed inset-0 bg-black/85 backdrop-blur-xl" 
        onClick={onClose} 
      />

      <div className="relative z-10 w-full max-w-sm rounded-3xl bg-[#09090b]/95 backdrop-blur-2xl border border-white/15 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.95)] space-y-4 font-sans animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-[#d1fe17] p-0.5 flex items-center justify-center">
              <div className="w-full h-full bg-black rounded-[10px] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#d1fe17]" />
              </div>
            </div>
            <div>
              <h3 className="text-xs font-black uppercase text-white font-mono tracking-wider">
                Acceso al Bunker
              </h3>
              <span className="text-[10px] text-zinc-400 font-mono block">
                Wild Wolves CDMX OS
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-[#121215] p-1 rounded-xl border border-white/10 text-[10px] font-mono font-bold">
          <button
            type="button"
            onClick={() => { setMode('login'); setMessage(null); }}
            className={`py-1.5 rounded-lg transition ${mode === 'login' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            Ingresar
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setMessage(null); }}
            className={`py-1.5 rounded-lg transition ${mode === 'signup' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            Registro
          </button>
          <button
            type="button"
            onClick={() => { setMode('magic_link'); setMessage(null); }}
            className={`py-1.5 rounded-lg transition ${mode === 'magic_link' ? 'bg-[#d1fe17] text-black' : 'text-zinc-400 hover:text-white'}`}
          >
            Magic Link
          </button>
        </div>

        {message && (
          <div className={`p-2.5 rounded-xl text-xs font-mono flex items-center gap-2 ${
            message.type === 'success' 
              ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-300' 
              : 'bg-rose-950/80 border border-rose-500/40 text-rose-300'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#d1fe17]" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            )}
            <span className="text-[11px] leading-snug">{message.text}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-zinc-400 block uppercase">
                Nombre Completo del Atleta o Tutor
              </label>
              <div className="relative">
                <Users className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Mateo Valenzuela"
                  className="w-full bg-[#121215] border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#d1fe17] font-mono"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-mono text-zinc-400 block uppercase">
              Correo Electrónico
            </label>
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="atleta@wildwolves.mx"
                className="w-full bg-[#121215] border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#d1fe17] font-mono"
              />
            </div>
          </div>

          {mode !== 'magic_link' && (
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-zinc-400 block uppercase">
                Contraseña
              </label>
              <div className="relative">
                <Key className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#121215] border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-[#d1fe17] font-mono"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#d1fe17] hover:bg-lime-400 text-black text-xs font-black font-mono uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-lime-950/40 mt-2 disabled:opacity-50"
          >
            {loading ? (
              <span>Procesando...</span>
            ) : (
              <>
                <span>
                  {mode === 'login' && 'Entrar al Bunker'}
                  {mode === 'signup' && 'Crear Cuenta'}
                  {mode === 'magic_link' && 'Enviar Acceso'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-1 border-t border-white/5">
          <span className="text-[9px] font-mono text-zinc-500">
            Seguridad Supabase RLS & Cifrado de Grado Deportivo 🐺
          </span>
        </div>
      </div>
    </div>
  );
};
