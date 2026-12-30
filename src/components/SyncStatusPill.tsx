'use client';

import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  CloudOff, 
  RefreshCw, 
  Database,
  CheckCircle2
} from 'lucide-react';
import { offlineSyncEngine, SyncStatusState } from '@/services/offlineSyncEngine';
import { isSupabaseConfigured } from '@/services/supabaseClient';

export const SyncStatusPill: React.FC = () => {
  const [status, setStatus] = useState<SyncStatusState>('local_only');
  const [pendingCount, setPendingCount] = useState<number>(0);

  useEffect(() => {
    return offlineSyncEngine.subscribe((newStatus, count) => {
      setStatus(newStatus);
      setPendingCount(count);
    });
  }, []);

  const handleClick = () => {
    if (isSupabaseConfigured) {
      offlineSyncEngine.flushQueue();
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <div 
        className="px-2 py-0.5 rounded-full bg-zinc-800/80 border border-zinc-700/80 text-zinc-300 text-[9px] font-mono flex items-center gap-1 shadow-sm"
        title="Supabase no configurado en variables de entorno. Operando en Modo Local Seguro."
      >
        <Database className="w-2.5 h-2.5 text-zinc-400" />
        <span>Modo Local</span>
      </div>
    );
  }

  if (status === 'syncing') {
    return (
      <button 
        type="button"
        onClick={handleClick}
        className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px] font-mono font-bold flex items-center gap-1 shadow-sm animate-pulse cursor-pointer"
        title="Sincronizando con Supabase..."
      >
        <RefreshCw className="w-2.5 h-2.5 animate-spin text-amber-400" />
        <span>Sincronizando...</span>
      </button>
    );
  }

  if (status === 'offline_pending') {
    return (
      <button 
        type="button"
        onClick={handleClick}
        className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[9px] font-mono font-bold flex items-center gap-1 shadow-sm cursor-pointer"
        title="Sin señal en duela. Operaciones en cola de espera para subir a la nube."
      >
        <CloudOff className="w-2.5 h-2.5 text-amber-400" />
        <span>Sin señal ({pendingCount})</span>
      </button>
    );
  }

  return (
    <button 
      type="button"
      onClick={handleClick}
      className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[9px] font-mono font-bold flex items-center gap-1 shadow-sm cursor-pointer hover:bg-emerald-500/25 transition"
      title="Conexión en línea y datos sincronizados con la nube Supabase"
    >
      <CheckCircle2 className="w-2.5 h-2.5 text-[#d1fe17]" />
      <span>Nube al día</span>
    </button>
  );
};
