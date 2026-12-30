'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { saveVideoClip, SavedVideoClip } from '@/storage/videoClipStore';

export type RecordingMode = 'clean' | 'skeleton';

export interface RecordedClip {
  id: string;
  blob: Blob;
  url: string;
  filename: string;
  sizeBytes: number;
  durationSeconds: number;
  timestamp: number;
  mode: RecordingMode;
  zoneName?: string;
  isMake?: boolean;
}

export interface UseSessionRecorderOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  onClipRecorded?: (clip: RecordedClip) => void;
}

/**
 * Universal safe MIME type probing for Android Chrome & Desktop
 */
function getSupportedMimeType(): string {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return '';
  }

  const codecs = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];

  for (const codec of codecs) {
    try {
      if (MediaRecorder.isTypeSupported(codec)) {
        return codec;
      }
    } catch {
      // Ignore exception if checking unsupported mime type
    }
  }

  return '';
}

/**
 * Formats a Date object to YYYYMMDD-HHMMSS
 */
function formatTimestampForFilename(d: Date): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const min = pad(d.getMinutes());
  const ss = pad(d.getSeconds());
  return `${yyyy}${mm}${dd}-${hh}${min}${ss}`;
}

export function useSessionRecorder({
  videoRef,
  canvasRef,
  onClipRecorded,
}: UseSessionRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBytes, setRecordedBytes] = useState(0);
  const [recordingMode, setRecordingMode] = useState<RecordingMode>('clean');
  const [clips, setClips] = useState<RecordedClip[]>([]);
  const [latestClip, setLatestClip] = useState<RecordedClip | null>(null);
  const [recorderError, setRecorderError] = useState<string | null>(null);
  const [saveSuccessToast, setSaveSuccessToast] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const recordStartTimeRef = useRef<number>(0);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderAnimFrameRef = useRef<number | null>(null);

  // Clean up object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (renderAnimFrameRef.current) cancelAnimationFrame(renderAnimFrameRef.current);
      clips.forEach((clip) => {
        try {
          URL.revokeObjectURL(clip.url);
        } catch {}
      });
    };
  }, [clips]);

  const triggerBrowserDownload = useCallback((url: string, filename: string) => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
        } catch {}
      }, 1000);
    } catch (err) {
      console.warn('Auto download trigger failed:', err);
    }
  }, []);

  const startRecording = useCallback(() => {
    setRecorderError(null);
    setSaveSuccessToast(null);

    const video = videoRef.current;
    if (!video) {
      setRecorderError('Error al grabar: El elemento de video no está disponible.');
      return;
    }

    // Direct MediaStream from video or fallback
    const rawStream = video.srcObject as MediaStream | null;
    if (!rawStream || !rawStream.active || rawStream.getVideoTracks().length === 0) {
      setRecorderError('Error al grabar: La cámara no tiene un stream activo de video.');
      return;
    }

    try {
      let streamToRecord: MediaStream;

      if (recordingMode === 'skeleton' && canvasRef.current) {
        // Offscreen composite canvas combining live video + overlay canvas
        const compositeCanvas = document.createElement('canvas');
        compositeCanvas.width = video.videoWidth || 640;
        compositeCanvas.height = video.videoHeight || 480;
        const ctx = compositeCanvas.getContext('2d');
        offscreenCanvasRef.current = compositeCanvas;

        const drawFrame = () => {
          if (ctx && video.readyState >= 2) {
            ctx.drawImage(video, 0, 0, compositeCanvas.width, compositeCanvas.height);
            if (canvasRef.current) {
              ctx.drawImage(canvasRef.current, 0, 0, compositeCanvas.width, compositeCanvas.height);
            }
          }
          renderAnimFrameRef.current = requestAnimationFrame(drawFrame);
        };
        drawFrame();

        streamToRecord = compositeCanvas.captureStream(30);
      } else {
        // Direct stream for maximum stability and lag-free Android execution
        streamToRecord = rawStream;
      }

      const mimeType = getSupportedMimeType();
      const options: MediaRecorderOptions = mimeType ? { mimeType } : {};
      
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(streamToRecord, options);
      } catch {
        // If preferred options fail on mobile, instantiate without options
        recorder = new MediaRecorder(streamToRecord);
      }

      recordedChunksRef.current = [];
      setRecordedBytes(0);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
          setRecordedBytes((prev) => prev + e.data.size);
        }
      };

      recorder.onerror = (e: any) => {
        const errorMsg = e.error?.message || e.message || 'Fallo desconocido en el grabador';
        setRecorderError(`Error al grabar: ${errorMsg}`);
        setIsRecording(false);
      };

      recorder.onstop = async () => {
        if (renderAnimFrameRef.current) {
          cancelAnimationFrame(renderAnimFrameRef.current);
          renderAnimFrameRef.current = null;
        }

        const effectiveMime = recorder.mimeType || mimeType || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: effectiveMime });

        if (blob.size === 0) {
          setRecorderError('Error al grabar: archivo vacío (0 bytes). Asegúrate de conceder permisos de cámara.');
          return;
        }

        const url = URL.createObjectURL(blob);
        const duration = Math.max(1, Math.round((Date.now() - recordStartTimeRef.current) / 1000));
        const extension = effectiveMime.includes('mp4') ? 'mp4' : 'webm';
        const filename = `wildwolves-${formatTimestampForFilename(new Date())}.${extension}`;

        const newClip: RecordedClip = {
          id: `clip_${Date.now()}`,
          blob,
          url,
          filename,
          sizeBytes: blob.size,
          durationSeconds: duration,
          timestamp: Date.now(),
          mode: recordingMode,
        };

        setClips((prev) => [newClip, ...prev]);
        setLatestClip(newClip);

        // 1. Auto-save to IndexedDB (survives refreshes & offline)
        try {
          const dbItem: SavedVideoClip = {
            id: newClip.id,
            filename: newClip.filename,
            mimeType: effectiveMime,
            sizeBytes: blob.size,
            durationSec: duration,
            createdAt: newClip.timestamp,
            blob,
          };
          await saveVideoClip(dbItem);
        } catch (dbErr) {
          console.warn('Could not save clip to IndexedDB:', dbErr);
        }

        // 2. Trigger automatic download into mobile Download folder
        triggerBrowserDownload(url, filename);

        // 3. Show green success confirmation toast
        const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);
        setSaveSuccessToast(`✅ Video guardado en Descargas (${sizeMb} MB)`);
        setTimeout(() => setSaveSuccessToast(null), 4000);

        if (onClipRecorded) {
          onClipRecorded(newClip);
        }
      };

      // Guaranteed non-empty chunks every 250ms
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      recordStartTimeRef.current = Date.now();
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err: any) {
      console.warn('Failed to start MediaRecorder:', err);
      setRecorderError(`Error al iniciar grabación: ${err?.message || 'MediaRecorder no soportado'}`);
      setIsRecording(false);
    }
  }, [videoRef, canvasRef, recordingMode, onClipRecorded, triggerBrowserDownload]);

  const stopRecording = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        // Request any remaining buffered data right before stopping
        if (typeof mediaRecorderRef.current.requestData === 'function') {
          mediaRecorderRef.current.requestData();
        }
      } catch {}
      
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }

    setIsRecording(false);
  }, []);

  const downloadClip = useCallback((clip?: RecordedClip | null) => {
    const target = clip || latestClip;
    if (!target) return;
    triggerBrowserDownload(target.url, target.filename);
  }, [latestClip, triggerBrowserDownload]);

  return {
    isRecording,
    recordingSeconds,
    recordedBytes,
    recordingMode,
    setRecordingMode,
    startRecording,
    stopRecording,
    latestClip,
    clips,
    downloadClip,
    recorderError,
    saveSuccessToast,
    clearRecorderError: () => setRecorderError(null),
  };
}
