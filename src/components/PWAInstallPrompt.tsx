'use client';

import React, { useState, useEffect } from 'react';
import { Download, Share2, PlusSquare, X } from 'lucide-react';

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if running as standalone PWA
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    setIsStandalone(Boolean(standalone));

    // Check if iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const iOS = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(iOS);

    // Listen for beforeinstallprompt
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIOS) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  return (
    <div className="fixed bottom-20 inset-x-3 z-50 max-w-md mx-auto p-3 rounded-2xl bg-[#121215]/95 backdrop-blur-xl border border-[#d1fe17]/40 shadow-2xl flex items-center justify-between gap-3 text-xs font-sans animate-in slide-in-from-bottom-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-[#d1fe17] p-0.5 shrink-0">
          <div className="w-full h-full bg-black rounded-[10px] flex items-center justify-center font-black text-[#d1fe17] text-xs">
            W
          </div>
        </div>
        <div className="min-w-0">
          <span className="font-bold text-white block truncate">
            Instalar App Wild Wolves CDMX
          </span>
          <span className="text-[10px] text-zinc-400 font-mono block truncate">
            {isIOS 
              ? 'Toca Compartir y "Agregar a Inicio"' 
              : 'Acceso offline instantáneo en la duela'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="px-3 py-1.5 rounded-xl bg-[#d1fe17] hover:bg-lime-400 text-black text-xs font-black font-mono flex items-center gap-1 shadow cursor-pointer transition active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instalar</span>
          </button>
        ) : (
          <div className="flex items-center gap-1 text-[10px] font-mono text-[#d1fe17] bg-[#d1fe17]/10 px-2 py-1 rounded-lg border border-[#d1fe17]/20">
            <Share2 className="w-3 h-3" />
            <span>Compartir</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 rounded-lg text-zinc-500 hover:text-white transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
