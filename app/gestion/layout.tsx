import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'WILD WOLVES — Sistema Interno de Gestión (CDMX / GAM / EDOMEX)',
  description:
    'Panel administrativo interno para EDEN Juventino Rosas (CDMX / GAM) y El Tenayo (EDOMEX): alumnos, asistencias, tienda, finanzas, reportes y respaldos.',
};

export default function GestionLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen w-full bg-[#0B0F19] text-white">{children}</div>;
}
