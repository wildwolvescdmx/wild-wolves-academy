'use client';

import React from 'react';
import { Crosshair, Dumbbell, Trophy, Users } from 'lucide-react';

export type MainTabType = 'cancha' | 'entrenos' | 'partidos' | 'club';

interface BottomNavProps {
  activeTab: MainTabType;
  onChangeTab: (tab: MainTabType) => void;
}

export default function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const tabs = [
    {
      id: 'cancha' as MainTabType,
      label: 'Cancha',
      sublabel: 'Estudio IA',
      icon: Crosshair,
    },
    {
      id: 'entrenos' as MainTabType,
      label: 'Entrenos',
      sublabel: 'Drills & HIIT',
      icon: Dumbbell,
    },
    {
      id: 'partidos' as MainTabType,
      label: 'Partidos',
      sublabel: 'En Vivo',
      icon: Trophy,
    },
    {
      id: 'club' as MainTabType,
      label: 'Club',
      sublabel: 'Roster & Lista',
      icon: Users,
    },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#09090b]/95 backdrop-blur-xl border-t border-[#27272a] px-2 pb-safe select-none">
      <div className="max-w-md mx-auto grid grid-cols-4 h-16 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 transition-all duration-200 relative ${
                isActive ? 'text-[#d1fe17]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {/* Indicador activo superior */}
              {isActive && (
                <span className="absolute top-0 w-8 h-0.5 bg-[#d1fe17] rounded-full shadow-[0_0_10px_#d1fe17]" />
              )}
              
              <div className={`p-1 rounded-xl transition-all ${
                isActive ? 'bg-[#d1fe17]/10' : ''
              }`}>
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} />
              </div>
              
              <span className="text-[11px] font-bold tracking-tight mt-0.5 leading-none">
                {tab.label}
              </span>
              <span className="text-[9px] text-zinc-500 font-mono tracking-tighter leading-none mt-0.5">
                {tab.sublabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
