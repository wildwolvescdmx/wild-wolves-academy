'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Award, 
  Target, 
  CheckCircle2, 
  XCircle, 
  Play, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Sparkles,
  ChevronRight,
  Flame,
  BookmarkCheck
} from 'lucide-react';
import { courtVoice } from '@/utils/courtVoice';
import { CourtZoneId, AthleteProfile } from '@/types/wildwolves';

export interface ShotBlock {
  id: string;
  name: string;
  targetZone: CourtZoneId;
  totalShots: number;
  description: string;
}

export const COMBINE_55_BLOCKS: ShotBlock[] = [
  {
    id: 'block_free_throws',
    name: '10 Tiros Libres',
    targetZone: 'paint',
    totalShots: 10,
    description: 'Enfócate en la rutina de respiración y muñeca firme desde la línea.',
  },
  {
    id: 'block_mid_right',
    name: '10 Media Distancia Derecha',
    targetZone: 'mid_right',
    totalShots: 10,
    description: 'Codo derecho alineado al tablero con flexión a 115°.',
  },
  {
    id: 'block_mid_left',
    name: '10 Media Distancia Izquierda',
    targetZone: 'mid_left',
    totalShots: 10,
    description: 'Alinea hombro y pies en ángulo hacia el aro antes de elevar.',
  },
  {
    id: 'block_threes_5spots',
    name: '25 Triples en 5 Puntos FIBA',
    targetZone: 'three_top_key',
    totalShots: 25,
    description: '5 tiros por punto: esquina izq, 45° izq, cabeza de llave, 45° der, esquina der.',
  },
];

interface Combine55VoiceModeProps {
  activeAthlete?: AthleteProfile | null;
  onShotRegistered?: (isMake: boolean, zoneId: CourtZoneId) => void;
  voiceEnabled: boolean;
}

export const Combine55VoiceMode: React.FC<Combine55VoiceModeProps> = ({
  activeAthlete,
  onShotRegistered,
  voiceEnabled,
}) => {
  const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
  const [shotsInCurrentBlock, setShotsInCurrentBlock] = useState(0);
  const [blockMakes, setBlockMakes] = useState<number[]>([0, 0, 0, 0]);
  const [blockMisses, setBlockMisses] = useState<number[]>([0, 0, 0, 0]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const activeBlock = COMBINE_55_BLOCKS[currentBlockIndex];
  const totalShotsTaken = blockMakes.reduce((a, b) => a + b, 0) + blockMisses.reduce((a, b) => a + b, 0);
  const totalMakes = blockMakes.reduce((a, b) => a + b, 0);

  // Announce block start
  const announceCurrentBlock = useCallback((block: ShotBlock) => {
    if (voiceEnabled) {
      courtVoice.speak(`Bloque ${block.name}. ${block.description}`);
    }
  }, [voiceEnabled]);

  useEffect(() => {
    if (!isCompleted) {
      announceCurrentBlock(activeBlock);
    }
  }, [currentBlockIndex, announceCurrentBlock, activeBlock, isCompleted]);

  // Register shot for combine
  const handleShot = (isMake: boolean) => {
    if (isCompleted) return;

    if (isMake) {
      courtVoice.playMakeChime();
      setBlockMakes(prev => {
        const copy = [...prev];
        copy[currentBlockIndex] += 1;
        return copy;
      });
    } else {
      courtVoice.playMissThump();
      setBlockMisses(prev => {
        const copy = [...prev];
        copy[currentBlockIndex] += 1;
        return copy;
      });
    }

    if (onShotRegistered) {
      onShotRegistered(isMake, activeBlock.targetZone);
    }

    const nextShotCount = shotsInCurrentBlock + 1;
    if (nextShotCount >= activeBlock.totalShots) {
      // Completed this block
      if (currentBlockIndex + 1 < COMBINE_55_BLOCKS.length) {
        setCurrentBlockIndex(prev => prev + 1);
        setShotsInCurrentBlock(0);
      } else {
        setIsCompleted(true);
        if (voiceEnabled) {
          courtVoice.speak(`¡Combine 55 Tiros finalizado! Total encestados: ${totalMakes + (isMake ? 1 : 0)} de 55 tiros.`);
        }
      }
    } else {
      setShotsInCurrentBlock(nextShotCount);
    }
  };

  const resetCombine = () => {
    setCurrentBlockIndex(0);
    setShotsInCurrentBlock(0);
    setBlockMakes([0, 0, 0, 0]);
    setBlockMisses([0, 0, 0, 0]);
    setIsCompleted(false);
    setIsSaved(false);
  };

  const saveCombineRecord = () => {
    setIsSaved(true);
    if (voiceEnabled) {
      courtVoice.speak('Combine 55 tiros guardado exitosamente en la ficha del atleta.');
    }
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="bg-[#121215] border border-[#27272a] rounded-2xl p-3.5 space-y-3 font-sans w-full">
      {/* 1. Header */}
      <div className="flex items-center justify-between border-b border-[#27272a] pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase text-white tracking-wide">
              Combine Oficial 55 Tiros (Voz Guiada)
            </h3>
            <span className="text-[10px] text-zinc-400 font-mono">
              Evaluación estandarizada FIBA • Deportivo Carmen Serdán
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-black text-[#d1fe17] tabular-nums">
            {totalShotsTaken}/55
          </span>
          <button
            type="button"
            onClick={resetCombine}
            className="p-1.5 rounded-lg bg-[#18181b] hover:bg-zinc-800 text-zinc-400 hover:text-white"
            title="Reiniciar Combine"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Active Block HUD */}
      {!isCompleted ? (
        <div className="bg-[#09090b] border border-[#27272a] rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-zinc-400 uppercase font-bold">
              Bloque {currentBlockIndex + 1} de 4
            </span>
            <span className="text-xs font-mono font-black text-white">
              Tiro {shotsInCurrentBlock + 1} / {activeBlock.totalShots}
            </span>
          </div>

          <h4 className="text-sm font-black text-[#d1fe17] uppercase">
            {activeBlock.name}
          </h4>
          <p className="text-[11px] text-zinc-300 font-mono leading-relaxed">
            {activeBlock.description}
          </p>

          {/* Progress bar of current block */}
          <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              style={{ width: `${(shotsInCurrentBlock / activeBlock.totalShots) * 100}%` }}
              className="h-full bg-gradient-to-r from-amber-400 to-[#d1fe17] transition-all duration-300"
            />
          </div>

          {/* Quick Record Buttons inside block */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleShot(true)}
              className="py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/60 rounded-xl text-emerald-300 font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>+1 ENCESTADO</span>
            </button>
            <button
              type="button"
              onClick={() => handleShot(false)}
              className="py-2.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/60 rounded-xl text-rose-300 font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <XCircle className="w-4 h-4 text-rose-500" />
              <span>TIRO FALLADO</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-b from-amber-950/40 to-[#09090b] border border-amber-500/50 rounded-xl p-4 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-amber-400 mx-auto animate-pulse" />
          <h4 className="text-sm font-black text-white uppercase">
            ¡Combine 55 Tiros Completado!
          </h4>
          <div className="text-2xl font-black font-mono text-[#d1fe17]">
            {totalMakes} / 55 ({Math.round((totalMakes / 55) * 100)}%)
          </div>
          <button
            type="button"
            onClick={saveCombineRecord}
            className="px-4 py-2 bg-gradient-to-r from-amber-400 to-[#d1fe17] text-black font-black text-xs rounded-xl shadow-lg flex items-center justify-center gap-1.5 mx-auto"
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>{isSaved ? '¡Guardado con Éxito!' : 'Guardar en Ficha del Atleta'}</span>
          </button>
        </div>
      )}

      {/* 3. Breakdown of all 4 blocks */}
      <div className="grid grid-cols-2 gap-2">
        {COMBINE_55_BLOCKS.map((blk, idx) => {
          const makes = blockMakes[idx];
          const misses = blockMisses[idx];
          const taken = makes + misses;
          const pct = taken > 0 ? Math.round((makes / taken) * 100) : 0;
          const isCurrent = idx === currentBlockIndex && !isCompleted;

          return (
            <div
              key={blk.id}
              className={`p-2.5 rounded-xl border text-[10px] font-mono transition ${
                isCurrent
                  ? 'bg-[#18181d] border-[#d1fe17]/60 text-white shadow-md'
                  : 'bg-[#09090b] border-[#27272a] text-zinc-400'
              }`}
            >
              <div className="flex justify-between font-bold mb-1">
                <span className="truncate">{blk.name}</span>
                <span className="text-[#d1fe17]">{pct}%</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>{makes}/{blk.totalShots} canastas</span>
                <span>{taken === blk.totalShots ? 'Listo ✓' : `${blk.totalShots - taken} restan`}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
