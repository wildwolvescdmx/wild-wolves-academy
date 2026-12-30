'use client';

import React, { useState } from 'react';
import AppHeader from './AppHeader';
import NavigationDrawer from './NavigationDrawer';
import BunkerBottomSheet, { PortalType } from './BunkerBottomSheet';
import { useSubscriptionTier } from '@/hooks/useSubscriptionTier';

interface AppShellProps {
  children?: React.ReactNode;
  activeNavId: string;
  onNavigate: (navId: string) => void;
  activePortal?: PortalType;
  onSelectPortal?: (portal: PortalType) => void;
  portalTitle?: string;
}

export default function AppShell({
  children,
  activeNavId,
  onNavigate,
  activePortal = 'alumno_free',
  onSelectPortal,
  portalTitle,
}: AppShellProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isBunkerOpen, setIsBunkerOpen] = useState(false);
  const { isPro } = useSubscriptionTier();

  const handlePortalSwitch = (portal: PortalType) => {
    if (onSelectPortal) {
      onSelectPortal(portal);
    } else {
      // Map portal to navId
      if (portal === 'alumno_free') onNavigate('portal_alumno_free');
      else if (portal === 'alumno_pro') onNavigate('portal_alumno_pro');
      else if (portal === 'tutor') onNavigate('portal_tutor');
      else if (portal === 'coach_master') onNavigate('portal_coach_master');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans pb-20 antialiased selection:bg-[#d1fe17] selection:text-black w-full max-w-full overflow-x-hidden">
      {/* 1. Header (strict h-14, visible ≡, compact tools) */}
      <AppHeader
        onOpenDrawer={() => setIsDrawerOpen(true)}
        onOpenBunkerSheet={() => setIsBunkerOpen(true)}
        activePortalTitle={portalTitle}
        isPro={isPro}
      />

      {/* 2. Slide-over Left Navigation Drawer (w-[280px] max-w-[82vw]) */}
      <NavigationDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeNavId={activeNavId}
        onNavigate={onNavigate}
        onOpenBunkerSheet={() => setIsBunkerOpen(true)}
        isPro={isPro}
      />

      {/* 3. Full-Width Bottom Sheet Modal for Búnker Switcher */}
      <BunkerBottomSheet
        isOpen={isBunkerOpen}
        onClose={() => setIsBunkerOpen(false)}
        activePortal={activePortal}
        onSelectPortal={handlePortalSwitch}
      />

      {/* Main Content Area */}
      <div className="w-full max-w-md mx-auto">
        {children}
      </div>
    </div>
  );
}
