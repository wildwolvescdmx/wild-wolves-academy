import React, { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import WildWolvesPWAApp from '@/src/App';
import ErrorBoundary from '@/components/ErrorBoundary';

export const viewport: Viewport = {
  themeColor: '#09090b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: 'Wild Wolves CDMX | PWA Offline Duela',
  description: 'Plataforma oficial PWA de alto rendimiento, análisis biomecánico y live tracking de Wild Wolves CDMX.',
  manifest: '/manifest.json',
};

export default function PWAPage() {
  return (
    <ErrorBoundary fallbackTitle="PWA Duela • Recuperación Segura">
      <Suspense fallback={
        <div className="min-h-screen bg-[#09090b] flex items-center justify-center text-[#d1fe17] font-mono text-xs">
          Cargando Wild Wolves CDMX OS...
        </div>
      }>
        <WildWolvesPWAApp />
      </Suspense>
    </ErrorBoundary>
  );
}
