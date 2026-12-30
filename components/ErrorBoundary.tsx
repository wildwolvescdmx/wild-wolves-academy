'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, LogIn, Terminal } from 'lucide-react';
import Link from 'next/link';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled client exception:', error, errorInfo);
  }

  public handleReload = () => {
    this.setState({ hasError: false, error: null });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      const currentPath = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';
      const loginUrl = `/login?next=${encodeURIComponent(currentPath)}`;

      return (
        <div className="min-h-[450px] w-full flex flex-col items-center justify-center p-6 bg-[#090c14] border border-amber-500/30 rounded-3xl text-center shadow-2xl my-6 max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3 shadow-lg">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <span className="text-[10px] font-mono font-bold px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase tracking-widest mb-2">
            Sesión y Duela Protegida • Wild Wolves CDMX
          </span>

          <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-wide">
            {this.props.fallbackTitle || 'Sesión no detectada / Reintentar conexión'}
          </h3>

          <p className="text-xs text-zinc-400 max-w-md mt-1.5 leading-relaxed">
            {this.props.fallbackMessage ||
              'No se pudieron sincronizar los datos en tiempo real o la sesión expiró. Puedes reintentar la conexión segura o iniciar sesión.'}
          </p>

          {/* DIAGNÓSTICO TÉCNICO EN VIVO */}
          <div className="mt-4 w-full p-3 rounded-2xl bg-black/80 border border-zinc-800 text-left space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 pb-1 border-b border-zinc-800/80">
              <Terminal className="w-3.5 h-3.5" />
              <span>🔍 Diagnóstico Técnico</span>
            </div>
            {this.state.error && (
              <p className="text-[10px] text-rose-300 font-mono break-words line-clamp-3">
                {this.state.error.toString()}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5 w-full">
            <button
              onClick={this.handleReload}
              className="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-600/30 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recargar Vista</span>
            </button>

            <Link
              href={loginUrl}
              className="py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/40 font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Iniciar Sesión</span>
            </Link>

            <a
              href="/"
              className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Ir al Inicio</span>
            </a>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
