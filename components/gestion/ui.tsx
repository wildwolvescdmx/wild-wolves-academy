'use client';

import React from 'react';
import { X } from 'lucide-react';

export function GlassCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-white/15 bg-[#111827]/85 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.45)] print-surface ${className}`}
    >
      {children}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  accent = 'cyan',
  icon,
  alert = false,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: 'cyan' | 'orange' | 'magenta' | 'emerald' | 'amber' | 'white';
  icon?: React.ReactNode;
  alert?: boolean;
}) {
  const accentMap = {
    cyan: 'border-[#00D8FF]/45 text-[#00D8FF]',
    orange: 'border-[#FF6B00]/50 text-[#FF6B00]',
    magenta: 'border-[#E6007E]/50 text-[#E6007E]',
    emerald: 'border-emerald-400/50 text-emerald-400',
    amber: 'border-amber-400/60 text-amber-300',
    white: 'border-white/25 text-white',
  };

  const borderClass = alert ? 'border-amber-400/80 bg-amber-500/10' : 'border-white/15 bg-[#111827]/90';

  return (
    <div
      className={`rounded-2xl border p-4 backdrop-blur-md transition print-surface print-break-inside-avoid ${borderClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 print-text-muted">
          {label}
        </span>
        {icon && (
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border bg-[#0B0F19]/80 ${accentMap[accent]}`}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-white print-text-dark">
        {value}
      </div>
      {sublabel && (
        <div className="mt-1 text-xs font-medium text-slate-300 print-text-muted">{sublabel}</div>
      )}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gestion-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-white/20 bg-[#0B0F19] shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/15 bg-[#111827] px-5 py-4">
          <div>
            <h2 id="gestion-modal-title" className="text-lg font-black text-white">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-white hover:bg-white/15 transition"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function FieldLabel({
  children,
  required,
}: {
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-200">
      {children}
      {required && <span className="ml-1 text-[#FF6B00]">*</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-xl border border-white/20 bg-[#0B0F19] px-3.5 py-2.5 text-sm font-medium text-white placeholder-slate-400 focus:border-[#00D8FF] focus:outline-none focus:ring-2 focus:ring-[#00D8FF]/30 transition min-h-[44px]';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#00D8FF] px-4 py-2.5 text-sm font-black text-[#0B0F19] hover:bg-[#38e2ff] active:scale-[0.98] transition min-h-[44px] disabled:opacity-50 disabled:pointer-events-none';

export const btnOrange =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-4 py-2.5 text-sm font-black text-white hover:bg-[#ff7f24] active:scale-[0.98] transition min-h-[44px] disabled:opacity-50 disabled:pointer-events-none';

export const btnMagenta =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#E6007E] px-4 py-2.5 text-sm font-black text-white hover:bg-[#ff1b96] active:scale-[0.98] transition min-h-[44px] disabled:opacity-50 disabled:pointer-events-none';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/15 active:scale-[0.98] transition min-h-[44px] disabled:opacity-50 disabled:pointer-events-none';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-[#0B0F19]/60 px-6 py-12 text-center">
      <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#00D8FF]/40 bg-[#00D8FF]/10 text-[#00D8FF]">
        {icon}
      </div>
      <h3 className="text-base font-black text-white">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-300">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
