import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';

const defaultSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dgzuttxfmrfcgsceczql.supabase.co';
const defaultSupabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_SYyJnZPqfIHN5cYH3I-5YQ_foTlKdNa';

export function getSupabaseAdmin(): SupabaseClient<Database> {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    defaultSupabaseAnonKey;

  return createClient<Database>(defaultSupabaseUrl, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
