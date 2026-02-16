import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Db } from '@/supabase/database.types';

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawSupabaseKey =
  String(
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ''
  ).trim();

const SUPABASE_CONFIG_ERROR =
  'Missing Supabase environment variables. Expected VITE_SUPABASE_URL and one of: VITE_SUPABASE_ANON_KEY, VITE_SUPABASE_KEY, VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY.';

const decodeJwtPayload = (token: string): string => {
  const parts = token.split('.');
  if (parts.length !== 3) return '';
  try {
    return atob(parts[1] || '');
  } catch {
    return '';
  }
};

const isUnsafeBrowserSupabaseKey = (value: string): boolean => {
  const key = String(value || '').trim();
  if (!key) return true;
  if (key.startsWith('sb_secret_')) return true;

  const payload = decodeJwtPayload(key).toLowerCase();
  return payload.includes('service_role') || payload.includes('"role":"service_role"');
};

const supabaseConfigError = !supabaseUrl || !rawSupabaseKey ? SUPABASE_CONFIG_ERROR : null;

export const isSupabaseConfigured = (): boolean => supabaseConfigError === null;
export const getSupabaseConfigError = (): string | null => supabaseConfigError;

if (rawSupabaseKey && isUnsafeBrowserSupabaseKey(rawSupabaseKey)) {
  throw new Error('Unsafe Supabase key detected in browser env. Use anon/publishable key only.');
}

if (supabaseConfigError) {
  console.error(supabaseConfigError);
}

let supabaseInstance: SupabaseClient<Db> | null = null;
let misconfiguredInstance: SupabaseClient<Db> | null = null;

function createMisconfiguredClient(): SupabaseClient<Db> {
  const message = getSupabaseConfigError() || 'Supabase client is not configured.';

  const throwConfigError = (): never => {
    throw new Error(message);
  };

  const proxyTarget: Record<string, unknown> = {};
  return new Proxy(proxyTarget, {
    get: () => throwConfigError(),
    set: () => throwConfigError(),
  }) as unknown as SupabaseClient<Db>;
}

export function getSupabaseClient(): SupabaseClient<Db> {
  if (!isSupabaseConfigured()) {
    if (!misconfiguredInstance) {
      misconfiguredInstance = createMisconfiguredClient();
    }
    return misconfiguredInstance;
  }

  if (!supabaseInstance) {
    supabaseInstance = createClient<Db>(supabaseUrl, rawSupabaseKey);
  }

  return supabaseInstance;
}

export const supabase = getSupabaseClient();
