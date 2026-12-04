import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_STORAGE_BUCKET = 'site-media';

const rawUrl = ((import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '')
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

const isPlaceholderUrl = !rawUrl || rawUrl.includes('your-project-ref.supabase.co');
const isPlaceholderKey = !rawAnonKey || rawAnonKey.includes('your-supabase-anon-public-key');

export const isSupabaseConfigured =
  !isPlaceholderUrl && !isPlaceholderKey && /^https?:\/\/.+/.test(rawUrl);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env and add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    );
  }
  return supabase;
}
