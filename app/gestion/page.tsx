import React from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { GestionApp } from '@/components/gestion/GestionApp';
import { AUTHORIZED_ADMIN_EMAIL } from '@/lib/gestion/constants';

export const dynamic = 'force-dynamic';

type InitialAuthStatus = 'loading' | 'unauthenticated' | 'unauthorized' | 'authorized';

async function resolveServerGestionAuth(): Promise<{
  initialAuthStatus: InitialAuthStatus;
  initialUserEmail: string;
}> {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const supabaseKey = (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return { initialAuthStatus: 'unauthenticated', initialUserEmail: '' };
  }

  try {
    const cookieStore = cookies();
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          // Session refresh cookies are written by middleware and /gestion/auth/callback
        },
      },
    });

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { initialAuthStatus: 'unauthenticated', initialUserEmail: '' };
    }

    const email = (user.email ?? '').trim();
    const isAuthorized = email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
    return {
      initialAuthStatus: isAuthorized ? 'authorized' : 'unauthorized',
      initialUserEmail: email,
    };
  } catch {
    return { initialAuthStatus: 'unauthenticated', initialUserEmail: '' };
  }
}

export default async function GestionPage() {
  const { initialAuthStatus, initialUserEmail } = await resolveServerGestionAuth();

  return (
    <GestionApp
      initialAuthStatus={initialAuthStatus}
      initialUserEmail={initialUserEmail}
    />
  );
}
