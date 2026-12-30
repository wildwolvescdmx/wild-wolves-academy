import React, { Suspense } from 'react';
import AlphaLabProModule from '@/src/modules/alpha-lab/AlphaLabProModule';

export const metadata = {
  title: 'Alpha Lab Pro | Wild Wolves CDMX',
  description: 'Visión Artificial, Biomecánica y Analítica de Tiro Avanzada en Deportivo Carmen Serdán',
};

export default function AlphaLabProPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-white p-4 max-w-md mx-auto pt-6 pb-24">
      <Suspense fallback={<div className="text-center py-10 font-mono text-zinc-500">Cargando Alpha Lab Pro...</div>}>
        <AlphaLabProModule />
      </Suspense>
    </div>
  );
}
