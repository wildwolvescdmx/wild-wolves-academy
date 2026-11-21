'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { 
  Shield, 
  Users, 
  ShoppingBag, 
  Dumbbell, 
  Home, 
  Menu, 
  X,
  HeartHandshake,
  BookOpen,
  Target,
  Flame,
  LogOut
} from 'lucide-react';
import DemoModeToggle from '@/components/DemoModeToggle';
import MobileDrawer from '@/components/MobileDrawer';

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [currentUserEmail, setCurrentUserEmail] = useState<string>('');

  const handleGlobalSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('SignOut error:', e);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('ww_user_role');
      localStorage.removeItem('ww_user_email');
      localStorage.removeItem('ww_student_name');
      localStorage.removeItem('ww_target_name');
      document.cookie = "user_role=; path=/; max-age=0";
      document.cookie = "user_email=; path=/; max-age=0";
      window.dispatchEvent(new Event('auth_changed'));
      window.location.href = '/login';
    }
  };

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const role = localStorage.getItem('ww_user_role') || '';
      const email = localStorage.getItem('ww_user_email') || '';
      setCurrentUserRole(role.toLowerCase().trim());
      setCurrentUserEmail(email.toLowerCase().trim());

      const handleAuthChange = () => {
        setCurrentUserRole((localStorage.getItem('ww_user_role') || '').toLowerCase().trim());
        setCurrentUserEmail((localStorage.getItem('ww_user_email') || '').toLowerCase().trim());
      };
      window.addEventListener('auth_changed', handleAuthChange);
      return () => window.removeEventListener('auth_changed', handleAuthChange);
    }
  }, []);

  // No mostrar Navbar en páginas de acceso aisladas
  if (
    pathname === '/login' || 
    pathname === '/apply-coach-ww' ||
    pathname === '/staff-portal-ww'
  ) {
    return null;
  }

  const isOwner = currentUserEmail === 'wildwolvescdmx@gmail.com';

  const allNavLinks = [
    {
      href: '/',
      label: 'Inicio',
      icon: Home,
      isActive: pathname === '/',
      isAccent: false,
      visible: true
    },
    {
      href: '/dashboard-student',
      label: currentUserRole === 'guardian' || currentUserRole === 'parent' ? 'Mi Zona (Familiar / Tutor)' : 'Mi Zona (Alumno)',
      icon: Dumbbell,
      isActive: pathname?.startsWith('/dashboard-student'),
      isAccent: false,
      visible: isOwner || currentUserRole === 'student'
    },
    {
      href: '/dashboard-guardian',
      label: 'Mi Zona (Familiar / Tutor)',
      icon: HeartHandshake,
      isActive: pathname?.startsWith('/dashboard-guardian'),
      isAccent: false,
      visible: isOwner || currentUserRole === 'guardian' || currentUserRole === 'parent'
    },
    {
      href: '/dashboard-coach',
      label: 'Duela (Coach)',
      icon: Users,
      isActive: pathname?.startsWith('/dashboard-coach'),
      isAccent: false,
      visible: isOwner || currentUserRole === 'coach' || currentUserRole === 'superadmin'
    },
    {
      href: '/nba-intelligence',
      label: 'Player DNA (NBA)',
      icon: Target,
      isActive: pathname?.startsWith('/nba-intelligence') || pathname?.startsWith('/player-dna'),
      isAccent: false,
      visible: isOwner
    },
    {
      href: '/marketplace',
      label: 'Bazar Lobo',
      icon: ShoppingBag,
      isActive: pathname?.startsWith('/marketplace'),
      isAccent: false,
      visible: false // Oculto hasta tener stock físico en el Deportivo Carmen Serdán
    },
    {
      href: '/rules-and-court',
      label: 'Reglas & Duela',
      icon: BookOpen,
      isActive: pathname === '/rules-and-court',
      isAccent: false,
      visible: isOwner
    },
    {
      href: '/master-bunker-hq',
      label: 'Búnker SuperAdmin',
      icon: Shield,
      isActive: pathname?.startsWith('/master-bunker-hq'),
      isAccent: true,
      visible: isOwner
    }
  ];

  const navLinks = allNavLinks.filter(item => item.visible);

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#09090b]/95 backdrop-blur-md border-b border-[#27272a] text-white shadow-lg font-sans w-full max-w-full overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          
          {/* Logo / Marca */}
          <Link href="/" className="flex items-center space-x-2 sm:space-x-3 group shrink-0 min-w-0">
            <div className="relative w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center shrink-0">
              <Image
                src="/logo-official.png"
                alt="Wild Wolves Logo"
                width={40}
                height={40}
                className="object-contain group-hover:scale-105 transition"
                priority
              />
            </div>
            <div className="min-w-0">
              <span className="font-black text-sm sm:text-lg tracking-wide block leading-none truncate">
                Wild Wolves <span className="text-[#d1fe17]">CDMX</span>
              </span>
              <span className="text-[9px] sm:text-[10px] text-zinc-400 font-mono block truncate">Carmen Serdán OS</span>
            </div>
          </Link>

          {/* Navegación por Módulos y Portales (Desktop) */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-lg text-xs lg:text-sm font-medium transition flex items-center gap-1.5 ${
                    item.isAccent
                      ? item.isActive
                        ? 'bg-orange-700 text-white border border-orange-500/40 shadow-sm'
                        : 'text-orange-400 hover:bg-slate-800 border border-orange-500/30'
                      : item.isActive
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Acceso Móvil / Estado Rápido y Switch Demo */}
          <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
            {/* Píldora Demo visible en Navbar de forma compacta */}
            <DemoModeToggle variant="navbar" className="scale-90 sm:scale-100 origin-right" />

            {!currentUserEmail ? (
              <Link
                href="/login"
                className="hidden sm:inline-flex text-xs font-bold bg-[#d1fe17] text-black px-3 py-1.5 rounded-xl transition shadow-md shadow-lime-950/40"
              >
                Iniciar Sesión
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGlobalSignOut}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/90 hover:bg-rose-950/60 border border-zinc-700/80 hover:border-rose-500/50 text-zinc-300 hover:text-rose-300 text-xs font-bold transition shadow-sm cursor-pointer"
                  title="Cerrar sesión de forma segura"
                >
                  <LogOut className="w-3.5 h-3.5 text-zinc-400 group-hover:text-rose-400" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            )}

            {/* Badge de Sincronización (Solo Dueño/Admin) */}
            {isOwner && (
              <span className="hidden xl:inline-block text-xs bg-emerald-500/10 text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-500/20 font-medium">
                🟢 Sistema Sincronizado
              </span>
            )}

            {/* Botón Hamburguesa Móvil (100% visible dentro del viewport, sin salirse) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-[#18181b] border border-[#27272a] text-zinc-300 hover:text-[#d1fe17] hover:border-[#d1fe17]/40 transition min-w-[38px] min-h-[38px] flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
              aria-label="Abrir menú de navegación lateral"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

        </div>
      </header>

      {/* Drawer Lateral Izquierdo de Alto Rendimiento */}
      <MobileDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentUserRole={currentUserRole}
        currentUserEmail={currentUserEmail}
      />
    </>
  );
}

export default Navbar;
