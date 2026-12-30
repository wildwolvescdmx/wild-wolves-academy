'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

const STORAGE_KEY_MODO_SOL = 'ww_modo_sol_exterior';

export function useModoSolExterior() {
  const [isModoSol, setIsModoSol] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY_MODO_SOL);
      const active = stored === 'true';
      setIsModoSol(active);
      applyModoSolToDocument(active);
    } catch (e) {
      console.warn('Error reading modo sol preference:', e);
    }
  }, []);

  const toggleModoSol = () => {
    setIsModoSol((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(STORAGE_KEY_MODO_SOL, String(next));
          applyModoSolToDocument(next);
        } catch (e) {}
      }
      return next;
    });
  };

  return { isModoSol, toggleModoSol };
}

function applyModoSolToDocument(active: boolean) {
  if (typeof document === 'undefined') return;
  if (active) {
    document.documentElement.classList.add('modo-sol-exterior');
    document.documentElement.setAttribute('data-modo-sol', 'true');
  } else {
    document.documentElement.classList.remove('modo-sol-exterior');
    document.documentElement.removeAttribute('data-modo-sol');
  }
}

interface ModoSolToggleProps {
  compact?: boolean;
  className?: string;
}

export default function ModoSolExteriorToggle({ compact = false, className = '' }: ModoSolToggleProps) {
  const { isModoSol, toggleModoSol } = useModoSolExterior();

  if (compact) {
    return (
      <button
        onClick={toggleModoSol}
        type="button"
        className={`flex items-center justify-center rounded-xl transition border p-1.5 ${
          isModoSol
            ? 'bg-[#d1fe17] text-black border-[#d1fe17] shadow-[0_0_12px_rgba(209,254,23,0.5)]'
            : 'bg-[#18181b] text-zinc-400 border-[#27272a] hover:text-white'
        } ${className}`}
        title={isModoSol ? 'Desactivar Modo Sol Exterior' : 'Activar Modo Sol Exterior (Carmen Serdán)'}
        aria-label="Alternar Modo Sol Exterior"
      >
        <Sun className={`w-4 h-4 ${isModoSol ? 'animate-spin-slow text-black fill-black' : ''}`} />
      </button>
    );
  }

  return (
    <div className={`flex items-center justify-between p-2.5 rounded-xl border transition ${
      isModoSol
        ? 'bg-[#d1fe17]/10 border-[#d1fe17] text-white shadow-sm'
        : 'bg-[#121215] border-[#27272a] text-zinc-300'
    } ${className}`}>
      <div className="flex items-center gap-2">
        <div className={`p-1.5 rounded-lg ${isModoSol ? 'bg-[#d1fe17] text-black' : 'bg-[#1e1e24] text-zinc-400'}`}>
          <Sun className="w-4 h-4" />
        </div>
        <div>
          <div className="text-xs font-bold flex items-center gap-1.5">
            <span>Modo Sol Exterior</span>
            {isModoSol && (
              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[#d1fe17] text-black font-black uppercase">
                ON
              </span>
            )}
          </div>
          <p className="text-[10px] text-zinc-400 leading-tight">
            Alto contraste para duela abierta en Carmen Serdán
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={toggleModoSol}
        className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition border ${
          isModoSol
            ? 'bg-[#d1fe17] text-black border-[#d1fe17] shadow-[0_0_10px_rgba(209,254,23,0.4)]'
            : 'bg-[#18181b] text-zinc-400 border-[#27272a] hover:text-white'
        }`}
      >
        {isModoSol ? 'Activo' : 'Activar'}
      </button>
    </div>
  );
}
