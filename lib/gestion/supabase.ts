import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AUTHORIZED_ADMIN_EMAIL } from './constants';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const supabaseKey = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();

export const isGestionSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let clientInstance: SupabaseClient | null = null;

export function getGestionSupabaseClient(): SupabaseClient | null {
  if (!isGestionSupabaseConfigured) return null;
  if (clientInstance) return clientInstance;

  // Use isSingleton: false so global @supabase/ssr cachedBrowserClient never overrides env keys,
  // while keeping default @supabase/ssr cookie names aligned with middleware and route handlers.
  clientInstance = createBrowserClient(supabaseUrl, supabaseKey, {
    isSingleton: false,
  });

  return clientInstance;
}

export function clearLegacyGestionCookies(): void {
  if (typeof document === 'undefined') return;
  const legacyNames = ['sb-ww-gestion-auth', 'sb-ww-gestion-auth-code-verifier', 'sb-auth-token'];
  for (const base of legacyNames) {
    document.cookie = `${base}=; path=/; max-age=0; SameSite=Lax`;
    for (let i = 0; i < 6; i += 1) {
      document.cookie = `${base}.${i}=; path=/; max-age=0; SameSite=Lax`;
    }
  }
}

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL;
}

export function getGestionSupabaseUrl(): string {
  return supabaseUrl;
}
