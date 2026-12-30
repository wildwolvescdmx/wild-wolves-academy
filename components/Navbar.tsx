'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { 
  Shield, 
  Users, 
  Home, 
  Menu, 
  LogOut,
  Target,
  Crown,
  ChevronDown,
  Eye,
  LogIn
} from 'lucide-react';
import MobileDrawer from '@/components/MobileDrawer';
import { evaluateRoleAccess, normalizeRole } from '@/src/lib/roleAccess';

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [currentUserEmail, setCurrentUserEmail] = useState<string>('');
  const [auditDropdownOpen, setAuditDropdownOpen] = useState(false);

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

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname.startsWith('/gestion')) {
        return;
      }
      const syncFromStorage = () => {
        const role = localStorage.getItem('ww_user_role') || '';
        const email = localStorage.getItem('ww_user_email') || '';
        setCurrentUserRole(role.toLowerCase().trim());
        setCurrentUserEmail(email.toLowerCase().trim());
      };

      syncFromStorage();

      // Check live session once
      supabase.auth.getUser().then(({ data }) => {
        if (data?.user) {
          const userEmail = (data.user.email || '').toLowerCase().trim();
          setCurrentUserEmail(userEmail);
          supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle()
            .then(({ data: profile }) => {
              const r = profile?.role || (normalizeRole('', userEmail) === 'owner_admin' ? 'owner_admin' : 'club_athlete');
              setCurrentUserRole(r);
              localStorage.setItem('ww_user_role', r);
              localStorage.setItem('ww_user_email', userEmail);
              document.cookie = `user_role=${r}; path=/; max-age=31536000; SameSite=Lax`;
            }, () => {});
        }
      }, () => {});

      window.addEventListener('auth_changed', syncFromStorage);
      return () => window.removeEventListener('auth_changed', syncFromStorage);
    }
  }, []);

  if (
    pathname === '/login' || 
    pathname === '/apply-coach-ww' ||
    pathname === '/staff-portal-ww' ||
    pathname?.startsWith('/gestion')
  ) {
    return null;
  }

  const roleCtx = evaluateRoleAccess(currentUserRole, currentUserEmail);
  const isOwner = roleCtx.isOwnerAdmin;
  const isCoach = roleCtx.canAccessCoach;

  // Clean, uncluttered links based on role
  const navLinks: Array<{ href: string; label: string; icon: any; isActive: boolean; isAccent?: boolean }> = [];

  if (isOwner) {
    navLinks.push({
      href: '/master-bunker-hq',
      label: '👑 Búnker Dueño',
      icon: Crown,
      isActive: pathname?.startsWith('/master-bunker-hq') || false,
      isAccent: true
    });
    navLinks.push({
      href: '/dashboard-coach',
      label: '📋 Duela Coach',
      icon: Users,
      isActive: pathname?.startsWith('/dashboard-coach') || false
    });
    navLinks.push({
      href: '/pwa',
      label: 'PWA Duela',
      icon: Target,
      isActive: pathname === '/pwa'
    });
  } else if (isCoach) {
    navLinks.push({
      href: '/dashboard-coach',
      label: '📋 Duela Coach',
      icon: Users,
      isActive: pathname?.startsWith('/dashboard-coach') || false,
      isAccent: true
    });
    navLinks.push({
      href: '/pwa',
      label: 'PWA Duela',
      icon: Target,
      isActive: pathname === '/pwa'
    });
  } else {
    navLinks.push({
      href: '/',
      label: 'Inicio',
      icon: Home,
      isActive: pathname === '/'
    });
    navLinks.push({
      href: '/pwa',
      label: 'PWA Duela',
      icon: Target,
      isActive: pathname === '/pwa'
    });
    if (roleCtx.role === 'parent') {
      navLinks.push({
        href: '/dashboard-guardian',
        label: 'Mi Zona Familiar',
        icon: Users,
        isActive: pathname?.startsWith('/dashboard-guardian') || false
      });
    } else {
      navLinks.push({
        href: '/dashboard-student',
        label: 'Mi Zona Alumno',
        icon: Users,
        isActive: pathname?.startsWith('/dashboard-student') || false
      });
    }
  }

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

          {/* Navegación Limpia y Despejada por Rol (Desktop) */}
          <nav className="hidden md:flex items-center space-x-1.5">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    item.isAccent
                      ? item.isActive
                        ? 'bg-[#d1fe17] text-black shadow-md shadow-[#d1fe17]/20 font-black'
                        : 'bg-[#d1fe17]/10 text-[#d1fe17] border border-[#d1fe17]/30 hover:bg-[#d1fe17]/20'
                      : item.isActive
                      ? 'bg-zinc-800 text-white border border-zinc-700'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Selector Desplegable "Auditar Vista" (Exclusivo Dueño / SuperAdmin) */}
            {isOwner && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAuditDropdownOpen(!auditDropdownOpen)}
                  className="px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold text-zinc-300 bg-zinc-900 border border-zinc-700/80 hover:text-white hover:border-zinc-500 transition flex items-center gap-1.5 cursor-pointer"
                  title="Auditar vistas de alumno y tutor"
                >
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  <span>Auditar Vista</span>
                  <ChevronDown className="w-3 h-3 text-zinc-400" />
                </button>

                {auditDropdownOpen && (
                  <div 
                    className="absolute right-0 mt-2 w-48 bg-[#121215] border border-zinc-700 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-top-1"
                    onClick={() => setAuditDropdownOpen(false)}
                  >
                    <div className="text-[10px] font-mono uppercase text-zinc-500 px-2 py-1">Vistas de Auditoría</div>
                    <Link
                      href="/dashboard-student"
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 hover:text-[#d1fe17] transition"
                    >
                      <span>🏀 Vista Alumno</span>
                    </Link>
                    <Link
                      href="/dashboard-guardian"
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 hover:text-purple-300 transition"
                    >
                      <span>👨‍👩‍👧 Vista Familiar / Tutor</span>
                    </Link>
                    <Link
                      href="/rules-and-court"
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-zinc-200 hover:bg-zinc-800 hover:text-amber-300 transition"
                    >
                      <span>📖 Reglas & Duela</span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Acceso y Perfil */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {/* Rol Badge real para usuarios autenticados */}
            {currentUserEmail ? (
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-zinc-800/90 border border-zinc-700 text-zinc-300">
                  {roleCtx.badgeLabelES}
                </span>

                <button
                  type="button"
                  onClick={handleGlobalSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800/90 hover:bg-rose-950/60 border border-zinc-700/80 hover:border-rose-500/50 text-zinc-300 hover:text-rose-300 text-xs font-bold transition shadow-sm cursor-pointer"
                  title="Cerrar sesión de forma segura"
                >
                  <LogOut className="w-3.5 h-3.5 text-zinc-400 group-hover:text-rose-400" />
                  <span className="hidden lg:inline">Cerrar Sesión</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold bg-[#d1fe17] text-black px-3.5 py-1.5 rounded-xl transition shadow-md shadow-lime-950/40 hover:brightness-105 cursor-pointer font-mono uppercase"
              >
                <LogIn className="w-3.5 h-3.5 text-black" />
                <span>Iniciar Sesión</span>
              </Link>
            )}

            {/* Botón Hamburguesa Móvil */}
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

      {/* Drawer Lateral Izquierdo Móvil */}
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
