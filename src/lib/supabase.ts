import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

const playLocal = import.meta.env.DEV && import.meta.env.MODE === 'play-local';
const hostedDev = import.meta.env.MODE === 'aurevia-dev';
const supabaseUrl = hostedDev ? 'https://qyjiqluwzhkyiwvfwepe.supabase.co'
  : playLocal ? `${window.location.origin}/__play_supabase` : import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = hostedDev ? import.meta.env.VITE_AUREVIA_DEV_PUBLIC_KEY as string | undefined
  : playLocal ? import.meta.env.VITE_PLAY_LOCAL_ANON_KEY as string | undefined
    : import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('tu-proyecto.supabase.co') &&
    !supabaseAnonKey.includes('reemplazar-con-anon-key'),
);

let client: SupabaseClient<Database> | null = null;
let playClient: SupabaseClient<Database> | null = null;

if (supabaseUrl && supabaseAnonKey) {
  client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!client || !isSupabaseConfigured) {
    throw new Error(
      'Supabase no está configurado. Define VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en tu archivo .env.local.',
    );
  }
  return client;
}

export function getPlaySupabaseClient(): SupabaseClient<Database> {
  if (!supabaseUrl || !supabaseAnonKey || !isSupabaseConfigured) {
    throw new Error('Supabase no está configurado para Aurevia Play.');
  }
  playClient ??= createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      storageKey: `aurevia-play-auth:${supabaseUrl}`,
      persistSession: true,
      autoRefreshToken: true,
      flowType: 'pkce',
      detectSessionInUrl: false,
    },
  });
  return playClient;
}

export const PRIVATE_STORAGE_BUCKET = 'aurevia-private';
