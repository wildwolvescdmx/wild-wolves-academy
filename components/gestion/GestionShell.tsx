'use client';

import React from 'react';
import {
  BarChart3,
  ClipboardCheck,
  CloudUpload,
  DatabaseBackup,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  ShoppingBag,
  Users,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { GestionTab, Sede } from '@/lib/gestion/types';
import { GlobalSedeSelector, OfficialLogo } from './BrandAssets';

export const NAV_ITEMS: Array<{
  id: GestionTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Inicio', icon: LayoutDashboard },
  { id: 'asistencia', label: 'Asistencia', shortLabel: 'Lista', icon: ClipboardCheck },
  { id: 'alumnos', label: 'Alumnos y Categorías', shortLabel: 'Alumnos', icon: Users },
  { id: 'tienda', label: 'Tienda Interna', shortLabel: 'Tienda', icon: ShoppingBag },
  { id: 'finanzas', label: 'Finanzas', shortLabel: 'Finanzas', icon: BarChart3 },
  { id: 'reportes', label: 'Reportes', shortLabel: 'Informes', icon: FileSpreadsheet },
  { id: 'respaldos', label: 'Respaldos y Exportación', shortLabel: 'Respaldo', icon: DatabaseBackup },
];

interface ToastState {
  type: 'success' | 'warning' | 'error';
  message: string;
}

interface GestionShellProps {
  activeTab: GestionTab;
  onTabChange: (tab: GestionTab) => void;
  sedes: Sede[];
  selectedSedeId: string;
  onSedeChange: (sedeId: string) => void;
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  lastSync: string | null;
  onSync: () => void;
  userEmail: string;
  onSignOut: () => void;
  toast: ToastState | null;
  onDismissToast: () => void;
  children: React.ReactNode;
}

export function GestionShell({
  activeTab,
  onTabChange,
  sedes,
  selectedSedeId,
  onSedeChange,
  isOnline,
  pendingCount,
  syncing,
  lastSync,
  onSync,
  userEmail,
  onSignOut,
  toast,
  onDismissToast,
  children,
}: GestionShellProps) {
  const formattedLastSync = lastSync
    ? new Date(lastSync).toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="min-h-screen w-full bg-[#0B0F19] text-white flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/15 bg-[#0B0F19]/95 backdrop-blur-xl z-30">
        <div className="flex items-center gap-3 border-b border-white/15 px-4 py-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#00D8FF]/50 bg-[#111827] p-1">
            <OfficialLogo name="lobo" className="h-10 w-10" imgClassName="h-10 w-10 object-contain" compactFallback />
          </div>
          <div className="min-w-0">
            <OfficialLogo
              name="wordmark"
              className="h-12 text-base"
              imgClassName="h-12 w-auto max-w-[148px] object-contain"
            />
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-[#00D8FF]">
              Gestión Interna
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5" aria-label="Módulos principales">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-extrabold transition min-h-[46px] ${
                  active
                    ? 'border border-[#00D8FF]/60 bg-[#00D8FF]/18 text-white shadow-[0_0_16px_rgba(0,216,255,0.2)]'
                    : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? 'text-[#00D8FF]' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/15 p-3 space-y-2.5">
          <div className="rounded-xl border border-white/10 bg-[#111827] px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Administrador
            </p>
            <p className="mt-0.5 truncate text-xs font-bold text-white" title={userEmail}>
              {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3 py-2.5 text-xs font-extrabold text-slate-200 hover:bg-white/15 hover:text-white transition min-h-[40px]"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Sticky Top Bar */}
        <header className="no-print sticky top-0 z-20 border-b border-white/15 bg-[#0B0F19]/92 backdrop-blur-xl px-3 sm:px-6 py-3">
          <div className="flex flex-col gap-3">
            {/* Row 1: Mobile brand + Connection + Sync */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 lg:hidden min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00D8FF]/50 bg-[#111827] p-1">
                  <OfficialLogo name="lobo" className="h-8 w-8" imgClassName="h-8 w-8 object-contain" compactFallback />
                </div>
                <div className="min-w-0">
                  <OfficialLogo
                    name="wordmark"
                    className="h-9 text-sm"
                    imgClassName="h-9 w-auto max-w-[120px] object-contain"
                  />
                  <span className="block text-[9px] font-bold uppercase tracking-widest text-[#00D8FF]">
                    CDMX · GAM · EDOMEX
                  </span>
                </div>
              </div>

              <div className="hidden lg:flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-widest text-slate-300">
                  {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
                </span>
                {formattedLastSync && (
                  <span className="rounded-lg border border-white/10 bg-[#111827] px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                    Últ. sinc: {formattedLastSync}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-black min-h-[38px] ${
                    isOnline
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{isOnline ? 'En línea' : 'Offline'}</span>
                </span>

                <button
                  type="button"
                  onClick={onSync}
                  disabled={syncing}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition min-h-[38px] ${
                    pendingCount > 0
                      ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-[0_0_16px_rgba(255,107,0,0.35)] hover:bg-[#ff7f24]'
                      : 'border-[#00D8FF]/60 bg-[#00D8FF]/15 text-[#00D8FF] hover:bg-[#00D8FF]/25'
                  }`}
                  title="Sincronizar cambios guardados en localStorage con Supabase"
                >
                  {syncing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CloudUpload className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Sincronizar</span>
                  {pendingCount > 0 && (
                    <span className="rounded-full bg-[#0B0F19] px-1.5 py-0.5 text-[10px] font-black text-white">
                      {pendingCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="lg:hidden inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-white/20 bg-white/5 text-slate-200 hover:bg-white/15"
                  aria-label="Cerrar sesión"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Row 2: Global Sede Selector */}
            <div className="overflow-x-auto pb-0.5">
              <GlobalSedeSelector
                sedes={sedes}
                selectedSedeId={selectedSedeId}
                onChange={onSedeChange}
              />
            </div>
          </div>
        </header>

        {/* Toast feedback */}
        {toast && (
          <div className="no-print sticky top-[118px] z-20 px-3 sm:px-6 pt-3">
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-bold shadow-xl backdrop-blur-md ${
                toast.type === 'success'
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                  : toast.type === 'warning'
                    ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                    : 'border-[#E6007E]/70 bg-[#E6007E]/20 text-pink-100'
              }`}
              role="status"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {toast.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" />
                ) : (
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                )}
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={onDismissToast}
                className="text-xs font-black underline shrink-0"
              >
                OK
              </button>
            </div>
          </div>
        )}

        {/* Active Module Content */}
        <main className="flex-1 px-3 sm:px-6 py-4 sm:py-6 pb-28 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (scrolls horizontally if needed for all 7 modules with big touch targets) */}
      <nav
        className="no-print lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#0B0F19]/95 backdrop-blur-xl px-1.5 py-1.5"
        aria-label="Navegación móvil"
      >
        <div className="grid grid-cols-7 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center rounded-xl py-2 px-0.5 text-[10px] font-extrabold transition min-h-[54px] ${
                  active
                    ? 'bg-[#00D8FF]/20 text-[#00D8FF] border border-[#00D8FF]/50'
                    : 'text-slate-300 border border-transparent'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="mt-1 truncate max-w-full leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
