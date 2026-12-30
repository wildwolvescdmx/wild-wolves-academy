'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Film, 
  Download, 
  Share2, 
  Play, 
  Trash2, 
  Check, 
  Clock, 
  HardDrive,
  Sparkles,
  X
} from 'lucide-react';
import { 
  getAllVideoClips, 
  deleteVideoClip, 
  SavedVideoClip 
} from '@/storage/videoClipStore';

interface RecordedClipsManagerProps {
  onSelectClipForReview?: (clip: SavedVideoClip) => void;
  onAnalyzeClip?: (clip: SavedVideoClip) => void;
  refreshTrigger?: number;
}

export const RecordedClipsManager: React.FC<RecordedClipsManagerProps> = ({
  onSelectClipForReview,
  onAnalyzeClip,
  refreshTrigger = 0,
}) => {
  const [clips, setClips] = useState<SavedVideoClip[]>([]);
  const [activePlaybackUrl, setActivePlaybackUrl] = useState<string | null>(null);
  const [activePlaybackName, setActivePlaybackName] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadClips = useCallback(async () => {
    try {
      const items = await getAllVideoClips();
      setClips(items);
    } catch (err) {
      console.warn('Error loading clips from IndexedDB:', err);
    }
  }, []);

  useEffect(() => {
    loadClips();
  }, [loadClips, refreshTrigger]);

  const handleDownload = (clip: SavedVideoClip) => {
    try {
      const url = URL.createObjectURL(clip.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = clip.filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        } catch {}
      }, 1000);
    } catch (err) {
      console.warn('Download failed:', err);
    }
  };

  const handleShare = async (clip: SavedVideoClip) => {
    try {
      const file = new File([clip.blob], clip.filename, { type: clip.mimeType || 'video/mp4' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Tiro Wild Wolves - ${clip.filename}`,
          text: `Revisa mi tiro grabado en la duela del Carmen Serdán con Wild Wolves OS 🐺⚡`,
        });
        return;
      }
    } catch {}

    // Fallback: copy link or blob url
    try {
      const url = URL.createObjectURL(clip.blob);
      await navigator.clipboard.writeText(url);
      setCopiedId(clip.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {}
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteVideoClip(id);
      setClips(prev => prev.filter(c => c.id !== id));
      if (activePlaybackUrl) {
        URL.revokeObjectURL(activePlaybackUrl);
        setActivePlaybackUrl(null);
      }
    } catch (err) {
      console.warn('Delete failed:', err);
    }
  };

  const handlePlayInline = (clip: SavedVideoClip) => {
    if (activePlaybackUrl) {
      URL.revokeObjectURL(activePlaybackUrl);
    }
    const url = URL.createObjectURL(clip.blob);
    setActivePlaybackUrl(url);
    setActivePlaybackName(clip.filename);
  };

  return (
    <div className="w-full bg-[#121215] border border-[#27272a] rounded-2xl p-3 shadow-xl space-y-2.5 font-sans">
      <div className="flex items-center justify-between border-b border-[#27272a] pb-2">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-[#d1fe17]" />
          <span className="text-xs font-mono font-bold text-zinc-200 uppercase tracking-wider">
            Clips Grabados ({clips.length})
          </span>
        </div>
        <span className="text-[10px] font-mono text-zinc-400">
          Guardados en Memoria Offline
        </span>
      </div>

      {/* Inline Video Playback Modal/Viewer */}
      {activePlaybackUrl && (
        <div className="p-2.5 rounded-xl bg-black border border-white/20 space-y-2 animate-in fade-in">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-[#d1fe17] truncate font-bold">
              Reproduciendo: {activePlaybackName}
            </span>
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(activePlaybackUrl);
                setActivePlaybackUrl(null);
              }}
              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-zinc-950">
            <video
              src={activePlaybackUrl}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}

      {clips.length === 0 ? (
        <div className="py-3 px-2 text-center rounded-xl bg-[#09090b] border border-dashed border-[#27272a]">
          <p className="text-[11px] font-mono text-zinc-500">
            Clips grabados (0) — Presiona <span className="text-rose-400 font-bold">● Grabar Video</span> para guardar tu primer clip en Descargas.
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[220px] overflow-y-auto overscroll-contain pr-1">
          {clips.map((clip) => {
            const sizeMb = (clip.sizeBytes / (1024 * 1024)).toFixed(1);
            return (
              <div 
                key={clip.id}
                className="p-2 rounded-xl bg-[#09090b] border border-[#27272a] hover:border-zinc-700 flex items-center justify-between gap-2 transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#d1fe17] shrink-0" />
                    <span className="text-xs font-mono font-bold text-zinc-200 truncate">
                      {clip.filename}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400 mt-0.5">
                    <span className="flex items-center gap-0.5">
                      <Clock className="w-3 h-3 text-zinc-500" />
                      {clip.durationSec}s
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <HardDrive className="w-3 h-3 text-zinc-500" />
                      {sizeMb} MB
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Direct Analyze Clip button */}
                  {onAnalyzeClip && (
                    <button
                      type="button"
                      onClick={() => onAnalyzeClip(clip)}
                      className="px-2 py-1.5 rounded-lg bg-[#d1fe17]/15 hover:bg-[#d1fe17]/25 text-[#d1fe17] border border-[#d1fe17]/40 text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Analizar biomecánica cuadro a cuadro"
                    >
                      <Sparkles className="w-3 h-3 text-[#d1fe17]" />
                      <span>Analizar</span>
                    </button>
                  )}

                  {/* Play inline */}
                  <button
                    type="button"
                    onClick={() => handlePlayInline(clip)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-300 border border-white/10 transition cursor-pointer"
                    title="Reproducir video"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-[#d1fe17]" />
                  </button>

                  {/* Download */}
                  <button
                    type="button"
                    onClick={() => handleDownload(clip)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-300 border border-white/10 transition cursor-pointer"
                    title="Descargar archivo a tu teléfono/laptop"
                  >
                    <Download className="w-3.5 h-3.5 text-[#d1fe17]" />
                  </button>

                  {/* Share */}
                  <button
                    type="button"
                    onClick={() => handleShare(clip)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-300 border border-white/10 transition cursor-pointer"
                    title="Compartir video"
                  >
                    {copiedId === clip.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5 text-sky-400" />
                    )}
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => handleDelete(clip.id)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-zinc-500 hover:text-rose-400 border border-white/10 transition cursor-pointer"
                    title="Eliminar clip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
