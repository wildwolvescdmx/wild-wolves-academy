import type { Metadata, Viewport } from 'next';
import WildWolvesPWAApp from '@/src/App';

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
  return <WildWolvesPWAApp />;
}
