import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { extractStorageObjectPath } from './domain';

export interface SupabaseRuntimeStatus {
  configured: boolean;
  urlHost: string | null;
  missingVars: string[];
}

function readEnvConfig(): { url: string; anonKey: string } {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const url = (env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  return { url, anonKey };
}

export function getSupabaseRuntimeStatus(): SupabaseRuntimeStatus {
  const { url, anonKey } = readEnvConfig();
  const missingVars: string[] = [];
  if (!url) missingVars.push('VITE_SUPABASE_URL');
  if (!anonKey) missingVars.push('VITE_SUPABASE_ANON_KEY');

  let urlHost: string | null = null;
  let validUrl = false;
  if (url) {
    try {
      const parsed = new URL(url);
      validUrl = parsed.protocol === 'https:';
      urlHost = parsed.host;
    } catch {
      validUrl = false;
    }
  }

  if (url && !validUrl) {
    missingVars.push('VITE_SUPABASE_URL (invalid https URL)');
  }

  return {
    configured: validUrl && Boolean(anonKey),
    urlHost,
    missingVars,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseRuntimeStatus().configured;
}

let supabaseInstance: SupabaseClient | null = null;
let cachedUrl = '';
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const status = getSupabaseRuntimeStatus();
  if (!status.configured) {
    return null;
  }

  const { url, anonKey } = readEnvConfig();

  if (supabaseInstance && cachedUrl === url && cachedKey === anonKey) {
    return supabaseInstance;
  }

  supabaseInstance = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 5,
      },
    },
  });
  cachedUrl = url;
  cachedKey = anonKey;
  return supabaseInstance;
}

export async function createPrivateSignedUrl(
  bucketName: string,
  rawPathOrUrl: string,
  expiresInSeconds = 900
): Promise<{ url: string | null; error: string | null }> {
  const client = getSupabaseClient();
  if (!client) {
    return { url: null, error: 'Supabase client is not configured.' };
  }

  const objectPath = extractStorageObjectPath(rawPathOrUrl, bucketName);
  if (!objectPath) {
    return { url: null, error: 'Document path is missing.' };
  }

  const { data, error } = await client.storage
    .from(bucketName)
    .createSignedUrl(objectPath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return {
      url: null,
      error: error?.message || `Unable to sign private object in ${bucketName}.`,
    };
  }

  return { url: data.signedUrl, error: null };
}

/**
 * Scrub legacy localStorage keys left by pre-hardening builds so sensitive PII,
 * cached admin objects, or demo flags never remain in browser storage.
 */
export function purgeLegacyLocalStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const legacyKeys = [
    'homease_admin_session',
    'homease_is_demo_mode',
    'homease_supabase_url',
    'homease_supabase_anon_key',
    'homease_data_providers',
    'homease_data_categories',
    'homease_data_laundry',
    'homease_data_jobs',
    'homease_data_customers',
    'homease_data_issues',
    'homease_data_ratings',
    'homease_data_themes',
  ];
  for (const key of legacyKeys) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage removal errors
    }
  }
}
