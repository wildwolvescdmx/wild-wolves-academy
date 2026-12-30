import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dgzuttxfmrfcgsceczql.supabase.co'
).trim();
const supabaseAnonKey = (
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_SYyJnZPqfIHN5cYH3I-5YQ_foTlKdNa'
).trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let browserClientInstance: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClientInstance) return browserClientInstance;

  // Use default @supabase/ssr cookie naming so browser and server clients stay synchronized
  browserClientInstance = createBrowserClient(supabaseUrl, supabaseAnonKey);

  return browserClientInstance;
}

export const supabase = getSupabaseBrowserClient();
