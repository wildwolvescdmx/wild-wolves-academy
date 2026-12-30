'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import { OFFICIAL_LOGOS } from '@/lib/gestion/constants';
import type { Sede } from '@/lib/gestion/types';

type LogoKey = keyof typeof OFFICIAL_LOGOS;

const LOGO_ALT: Record<LogoKey, string> = {
  lobo: 'Logo oficial Wild Wolves (rostro de lobo blanco con ojos cian)',
  wordmark: 'WILD WOLVES',
  huella: 'Huella de lobo Wild Wolves',
  cdmx: 'CDMX',
  gam: 'GAM',
  edomex: 'EDOMEX',
};

const LOGO_FALLBACK_LABEL: Record<LogoKey, string> = {
  lobo: 'WW',
  wordmark: 'WILD WOLVES',
  huella: 'WW',
  cdmx: 'CDMX',
  gam: 'GAM',
  edomex: 'EDOMEX',
};

interface OfficialLogoProps {
  name: LogoKey;
  className?: string;
  imgClassName?: string;
  compactFallback?: boolean;
  hideIfMissing?: boolean;
}

/**
 * Renders the EXACT official PNG assets from /public/logos/ without redrawing or altering them.
 * Checks img.complete && naturalWidth === 0 on mount so 404s that occur before React hydration
 * are still handled cleanly without showing native broken-image icons.
 */
export function OfficialLogo({
  name,
  className = '',
  imgClassName = 'h-full w-auto object-contain',
  compactFallback = false,
  hideIfMissing = false,
}: OfficialLogoProps) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  if (failed) {
    if (hideIfMissing) return null;
    if (name === 'lobo') {
      return (
        <span
          className={`inline-flex items-center justify-center rounded-xl border border-[#00D8FF]/60 bg-[#0B0F19] text-[#00D8FF] font-black tracking-tight ${className}`}
          title={`Coloca el archivo oficial en ${OFFICIAL_LOGOS.lobo}`}
        >
          <Shield className={compactFallback ? 'w-5 h-5' : 'w-8 h-8'} />
        </span>
      );
    }
    if (name === 'wordmark') {
      return (
        <span
          className={`inline-flex items-center font-black tracking-[0.14em] text-white whitespace-nowrap ${className}`}
          title={`Coloca el archivo oficial en ${OFFICIAL_LOGOS.wordmark}`}
        >
          <span>WILD</span>
          <span className="ml-1.5 text-[#00D8FF]">WOLVES</span>
        </span>
      );
    }
    const badgeColors =
      name === 'edomex'
        ? 'border-[#E6007E]/70 bg-[#E6007E]/20 text-white'
        : name === 'cdmx'
          ? 'border-[#00D8FF]/70 bg-[#00D8FF]/20 text-[#00D8FF]'
          : 'border-[#FF6B00]/70 bg-[#FF6B00]/20 text-[#FF6B00]';

    return (
      <span
        className={`inline-flex items-center justify-center rounded-md border px-1.5 py-0.5 text-[10px] font-black tracking-wider leading-none ${badgeColors} ${className}`}
        title={`Coloca el archivo oficial en ${OFFICIAL_LOGOS[name]}`}
      >
        {LOGO_FALLBACK_LABEL[name]}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
      <img
        ref={imgRef}
        src={OFFICIAL_LOGOS[name]}
        alt={LOGO_ALT[name]}
        className={imgClassName}
        onError={() => setFailed(true)}
      />
    </span>
  );
}

interface SedeBadgesProps {
  estadoRegion: Sede['estado_region'];
  size?: 'sm' | 'md';
  showModality?: boolean;
  permiteCobro?: boolean;
  precioDefault?: number;
}

export function SedeBadges({
  estadoRegion,
  size = 'sm',
  showModality = false,
  permiteCobro,
  precioDefault,
}: SedeBadgesProps) {
  const iconH = size === 'sm' ? 'h-5' : 'h-6';

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {estadoRegion === 'CDMX / GAM' ? (
        <>
          <span className="inline-flex items-center justify-center rounded-md border border-[#00D8FF]/55 bg-[#00D8FF]/12 px-2 py-0.5 leading-none">
            <OfficialLogo
              name="cdmx"
              className={iconH}
              imgClassName={`${iconH} w-auto object-contain`}
            />
          </span>
          <span className="inline-flex items-center justify-center rounded-md border border-[#FF6B00]/55 bg-[#FF6B00]/12 px-2 py-0.5 leading-none">
            <OfficialLogo
              name="gam"
              className={iconH}
              imgClassName={`${iconH} w-auto object-contain`}
            />
          </span>
        </>
      ) : (
        <span className="inline-flex items-center justify-center rounded-md border border-[#E6007E]/65 bg-[#E6007E]/15 px-2 py-0.5 leading-none">
          <OfficialLogo
            name="edomex"
            className={iconH}
            imgClassName={`${iconH} w-auto object-contain`}
          />
        </span>
      )}

      {showModality && typeof permiteCobro === 'boolean' && (
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wide border ${
            permiteCobro
              ? 'border-[#FF6B00]/60 bg-[#FF6B00]/20 text-[#FFD0AE]'
              : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
          }`}
        >
          {permiteCobro ? `Clase $${precioDefault ?? 40} MXN` : 'Gratuita · Ingreso Tienda'}
        </span>
      )}
    </span>
  );
}

interface GlobalSedeSelectorProps {
  sedes: Sede[];
  selectedSedeId: string;
  onChange: (sedeId: string) => void;
}

export function GlobalSedeSelector({
  sedes,
  selectedSedeId,
  onChange,
}: GlobalSedeSelectorProps) {
  const activeSedes = sedes.filter((s) => s.activa);

  // Show El Tenayo first, then EDEN Juventino Rosas, matching prompt ordering
  const orderedSedes = [...activeSedes].sort((a, b) => {
    if (a.estado_region === 'EDOMEX' && b.estado_region !== 'EDOMEX') return -1;
    if (a.estado_region !== 'EDOMEX' && b.estado_region === 'EDOMEX') return 1;
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="tablist"
      aria-label="Selector global de sede"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedSedeId === 'all'}
        onClick={() => onChange('all')}
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition min-h-[40px] ${
          selectedSedeId === 'all'
            ? 'border-[#00D8FF] bg-[#00D8FF]/20 text-white shadow-[0_0_16px_rgba(0,216,255,0.28)]'
            : 'border-white/15 bg-[#111827]/90 text-slate-300 hover:border-white/35 hover:text-white'
        }`}
      >
        <span>Todas las sedes</span>
      </button>

      {orderedSedes.map((sede) => {
        const isSelected = selectedSedeId === sede.id;
        const isEdomex = sede.estado_region === 'EDOMEX';
        return (
          <button
            key={sede.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(sede.id)}
            className={`inline-flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-xs font-extrabold transition min-h-[40px] ${
              isSelected
                ? isEdomex
                  ? 'border-[#E6007E] bg-[#E6007E]/25 text-white shadow-[0_0_16px_rgba(230,0,126,0.28)]'
                  : 'border-[#00D8FF] bg-[#00D8FF]/20 text-white shadow-[0_0_16px_rgba(0,216,255,0.28)]'
                : 'border-white/15 bg-[#111827]/90 text-slate-200 hover:border-white/35 hover:text-white'
            }`}
          >
            <span className="whitespace-nowrap">
              {sede.nombre.includes('El Tenayo') ? 'El Tenayo' : 'EDEN Juventino Rosas'}
            </span>
            <SedeBadges estadoRegion={sede.estado_region} size="sm" />
          </button>
        );
      })}
    </div>
  );
}
