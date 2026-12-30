'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

export interface CameraDimensions {
  width: number;
  height: number;
}

export interface CameraErrorState {
  code: string;
  message: string;
}

export interface UseReliableCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement>;
  isStreaming: boolean;
  status: 'idle' | 'requesting' | 'active' | 'error';
  facingMode: 'environment' | 'user';
  dimensions: CameraDimensions;
  trackLabel: string;
  cameraError: CameraErrorState | null;
  availableDevices: MediaDeviceInfo[];
  selectedDeviceId: string;
  startCamera: (facing?: 'environment' | 'user') => Promise<void>;
  stopCamera: () => void;
  switchCamera: () => Promise<void>;
  selectDevice: (deviceId: string) => Promise<void>;
  retry: () => Promise<void>;
}

export function useReliableCamera(initialFacing: 'environment' | 'user' = 'environment'): UseReliableCameraReturn {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [status, setStatus] = useState<'idle' | 'requesting' | 'active' | 'error'>('idle');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(initialFacing);
  const [dimensions, setDimensions] = useState<CameraDimensions>({ width: 0, height: 0 });
  const [trackLabel, setTrackLabel] = useState('');
  const [cameraError, setCameraError] = useState<CameraErrorState | null>(null);
  const [availableDevices, setAvailableDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  // Stop camera tracks cleanly
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach(track => {
          try {
            track.stop();
          } catch (e) {
            console.warn('Error al detener track:', e);
          }
        });
      } catch (e) {
        console.warn('Error en stopCamera:', e);
      }
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsStreaming(false);
    setStatus('idle');
    setDimensions({ width: 0, height: 0 });
    setTrackLabel('');
  }, []);

  // Safe enumeration of video input devices after permissions are acquired
  const queryDevices = useCallback(async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter(d => d.kind === 'videoinput');
        setAvailableDevices(videoInputs);
        return videoInputs;
      }
    } catch (e) {
      console.warn('No se pudieron consultar dispositivos de video:', e);
    }
    return [];
  }, []);

  // Primary open camera routine
  const openCamera = useCallback(async (targetFacing: 'environment' | 'user', targetDeviceId?: string) => {
    // 1. Clean previous stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => {
        try {
          t.stop();
        } catch (e) {}
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsStreaming(false);
    setStatus('requesting');
    setCameraError(null);

    const videoEl = videoRef.current;
    if (!videoEl) {
      const err = {
        code: 'ElementoNoEncontrado',
        message: 'El nodo <video> no se encuentra montado en el DOM.'
      };
      setCameraError(err);
      setStatus('error');
      return;
    }

    // Check secure context
    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost') {
      const err = {
        code: 'SecurityError',
        message: 'La cámara requiere un origen seguro con HTTPS para operar en dispositivos móviles.'
      };
      setCameraError(err);
      setStatus('error');
      return;
    }

    try {
      let stream: MediaStream | null = null;

      // 1. If targetDeviceId is explicitly provided (via selector)
      if (targetDeviceId) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { deviceId: { exact: targetDeviceId } },
            audio: false
          });
        } catch (errDev) {
          console.warn('Fallo al abrir con deviceId específico, recurriendo a facingMode:', errDev);
        }
      }

      // 2. Primary attempt with facingMode
      if (!stream) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: targetFacing },
            audio: false
          });
        } catch (primaryErr: any) {
          console.warn('Fallo intento primario con facingMode:', targetFacing, primaryErr);
          // 3. Fallback attempt with minimal constraints { video: true }
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
        }
      }

      if (!stream) {
        throw new Error('No se pudo obtener el flujo de cámara.');
      }

      streamRef.current = stream;

      // Bind to video element directly
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.autoplay = true;
      videoEl.srcObject = stream;

      // Read track label
      const activeTrack = stream.getVideoTracks()[0];
      if (activeTrack) {
        setTrackLabel(activeTrack.label || (targetFacing === 'environment' ? 'Lente Trasero' : 'Lente Frontal'));
      }

      // Attempt immediate play
      try {
        await videoEl.play();
      } catch (playErr) {
        console.warn('videoEl.play() requirió fallback o interacción:', playErr);
      }

      // Mark streaming immediately as play starts or readyState advances
      setIsStreaming(true);
      setStatus('active');
      setFacingMode(targetFacing);
      if (targetDeviceId) setSelectedDeviceId(targetDeviceId);

      // Measure dimensions
      if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        setDimensions({ width: videoEl.videoWidth, height: videoEl.videoHeight });
      }

      // Query devices in background
      queryDevices();
    } catch (err: any) {
      console.error('Error al inicializar cámara:', err);
      stopCamera();

      let code = err?.name || 'Error';
      let message = 'No se pudo iniciar el sensor de cámara.';

      if (code === 'NotAllowedError' || code === 'PermissionDeniedError') {
        message = 'Permiso denegado por el usuario o navegador.';
      } else if (code === 'NotReadableError' || code === 'TrackStartError') {
        message = 'La cámara está ocupada por otra app o el hardware se encuentra bloqueado.';
      } else if (code === 'OverconstrainedError') {
        message = 'La resolución o lente seleccionado no es compatible.';
      } else if (code === 'NotFoundError' || code === 'DevicesNotFoundError') {
        message = 'No se encontró ningún hardware de cámara en este equipo.';
      } else if (code === 'SecurityError') {
        message = 'Acceso bloqueado por política de seguridad o falta de HTTPS.';
      } else if (err?.message) {
        message = err.message;
      }

      setCameraError({ code, message });
      setStatus('error');
    }
  }, [queryDevices, stopCamera]);

  const startCamera = useCallback(async (facing?: 'environment' | 'user') => {
    await openCamera(facing || facingMode);
  }, [facingMode, openCamera]);

  const switchCamera = useCallback(async () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    
    // Stop tracks cleanly
    stopCamera();

    // 200ms Android camera HAL release wait
    await new Promise(r => setTimeout(r, 200));

    await openCamera(nextFacing);
  }, [facingMode, openCamera, stopCamera]);

  const selectDevice = useCallback(async (deviceId: string) => {
    stopCamera();
    await new Promise(r => setTimeout(r, 150));
    await openCamera(facingMode, deviceId);
  }, [facingMode, openCamera, stopCamera]);

  const retry = useCallback(async () => {
    await openCamera(facingMode);
  }, [facingMode, openCamera]);

  // Cleanup on mount / unmount ONLY
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    isStreaming,
    status,
    facingMode,
    dimensions,
    trackLabel,
    cameraError,
    availableDevices,
    selectedDeviceId,
    startCamera,
    stopCamera,
    switchCamera,
    selectDevice,
    retry,
  };
}
