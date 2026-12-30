'use client';

import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles, Radio } from 'lucide-react';
import { courtVoice } from '../../utils/courtVoice';

interface FenrirVoiceStatusProps {
  compact?: boolean;
  className?: string;
}

export default function FenrirVoiceStatus({ compact = false, className = '' }: FenrirVoiceStatusProps) {
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const handleToggle = () => {
    const next = !isEnabled;
    setIsEnabled(next);
    if (next) {
      courtVoice.playMakeChime();
      courtVoice.speak('¡Fenrir Voz activado para duela Carmen Serdán!');
      setIsSpeaking(true);
      setTimeout(() => setIsSpeaking(false), 2400);
    }
  };

  const handleTestVoice = () => {
    if (!isEnabled) {
      setIsEnabled(true);
    }
    courtVoice.playMakeChime();
    courtVoice.speak('¡Fenrir Voz en línea! Sistema de entrenamiento activo.');
    setIsSpeaking(true);
    setTimeout(() => setIsSpeaking(false), 2500);
  };

  if (compact) {
    return (
      <button
        onClick={handleToggle}
        type="button"
        className={`flex items-center gap-1.5 px-2 py-1 rounded-xl text-[10px] font-mono font-bold transition border ${
          isEnabled
            ? 'bg-[#18181b] border-[#d1fe17]/40 text-[#d1fe17] shadow-[0_0_8px_rgba(209,254,23,0.15)]'
            : 'bg-[#121215] border-[#27272a] text-zinc-500'
        } ${className}`}
        title={isEnabled ? 'Fenrir Voz Activo (Click para silenciar)' : 'Fenrir Voz Silenciado (Click para activar)'}
        aria-label="Alternar Fenrir Voz"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${isEnabled ? 'bg-[#d1fe17] animate-pulse' : 'bg-zinc-600'}`} />
        <span className="hidden sm:inline">FENRIR</span>
        <Volume2 className="w-3.5 h-3.5" />
      </button>
    );
  }

  return (
    <div className={`p-2.5 rounded-xl border bg-[#121215] transition ${
      isEnabled ? 'border-[#d1fe17]/30' : 'border-[#27272a]'
    } ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg ${
            isEnabled ? 'bg-[#d1fe17]/20 text-[#d1fe17]' : 'bg-[#18181b] text-zinc-500'
          }`}>
            <Radio className={`w-4 h-4 ${isSpeaking ? 'animate-pulse text-[#d1fe17]' : ''}`} />
          </div>
          <div>
            <div className="text-xs font-bold flex items-center gap-1.5 text-white">
              <span>FENRIR • VOZ</span>
              <span className={`text-[8px] font-mono px-1 py-0.2 rounded font-black ${
                isEnabled ? 'bg-[#d1fe17] text-black' : 'bg-zinc-700 text-zinc-300'
              }`}>
                {isEnabled ? 'ACTIVO' : 'OFF'}
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 leading-tight">
              Cues auditivos y voz en español mexicano
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isEnabled && (
            <button
              type="button"
              onClick={handleTestVoice}
              className="p-1 rounded-lg bg-[#18181b] hover:bg-zinc-700 text-zinc-300 hover:text-white border border-[#27272a] text-[10px] font-mono transition"
              title="Probar sonido y voz"
            >
              <Sparkles className="w-3 h-3 text-[#d1fe17]" />
            </button>
          )}
          <button
            type="button"
            onClick={handleToggle}
            className={`p-1.5 rounded-lg border transition ${
              isEnabled
                ? 'bg-[#d1fe17]/20 text-[#d1fe17] border-[#d1fe17]/40'
                : 'bg-[#18181b] text-zinc-500 border-[#27272a]'
            }`}
          >
            {isEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
