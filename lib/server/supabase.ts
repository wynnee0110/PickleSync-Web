import { createClient, SupabaseClient } from '@supabase/supabase-js';

function getSupabaseUrl(): string {
  return (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).replace(/\/+$/, '');
}

function getSupabaseAnonKey(): string {
  return (
    process.env.SUPABASE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  );
}

function getSupabaseServiceKey(): string {
  return process.env.SUPABASE_SERVICE_KEY || getSupabaseAnonKey();
}

export function getServerSupabaseConfig() {
  return {
    url: getSupabaseUrl(),
    anonKey: getSupabaseAnonKey(),
    serviceKey: getSupabaseServiceKey(),
  };
}

export function getServerSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getServerSupabaseConfig();
  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getServerSupabaseAdminClient(): SupabaseClient | null {
  const { url, serviceKey } = getServerSupabaseConfig();
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
