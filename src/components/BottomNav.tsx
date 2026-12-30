'use client';

import React from 'react';
import { 
  Users, 
  Target, 
  Layers, 
  Dumbbell, 
  Sparkles, 
  Flame 
} from 'lucide-react';
import { useSubscriptionTier } from '@/hooks/useSubscriptionTier';

export type MainTabType = 'club' | 'asistencia' | 'fisico' | 'pizarra' | 'alphalab';

interface BottomNavProps {
  activeTab: MainTabType;
  onChangeTab: (tab: MainTabType) => void;
}

export default function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const { isPro } = useSubscriptionTier();

  const tabs: {
    id: MainTabType;
    label: string;
    icon: any;
    isProBadge?: boolean;
  }[] = [
    {
      id: 'club',
      label: 'Perfil',
      icon: Users,
    },
    {
      id: 'asistencia',
      label: 'Cancha',
      icon: Target,
    },
    {
      id: 'fisico',
      label: 'Físico',
      icon: Flame,
    },
    {
      id: 'pizarra',
      label: 'Pizarra',
      icon: Layers,
    },
    {
      id: 'alphalab',
      label: 'Alpha Pro',
      icon: Sparkles,
      isProBadge: true,
    },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#09090b]/95 backdrop-blur-xl border-t border-[#27272a] px-1 pb-safe select-none">
      <div className="max-w-md mx-auto grid grid-cols-5 h-16 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 transition-all duration-200 relative ${
                isActive
                  ? tab.isProBadge
                    ? 'text-amber-400'
                    : 'text-[#d1fe17]'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {/* Indicador activo superior */}
              {isActive && (
                <span
                  className={`absolute top-0 w-8 h-0.5 rounded-full ${
                    tab.isProBadge
                      ? 'bg-amber-400 shadow-[0_0_10px_#f59e0b]'
                      : 'bg-[#d1fe17] shadow-[0_0_10px_#d1fe17]'
                  }`}
                />
              )}

              <div
                className={`p-1 rounded-xl transition-all relative ${
                  isActive
                    ? tab.isProBadge
                      ? 'bg-amber-400/10'
                      : 'bg-[#d1fe17]/10'
                    : ''
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
                {tab.isProBadge && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-gradient-to-r from-amber-400 to-[#d1fe17]" />
                )}
              </div>

              <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
