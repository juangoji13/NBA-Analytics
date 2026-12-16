import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured =
  Boolean(supabaseUrl && supabaseAnonKey) &&
  !supabaseUrl.includes('your-project.supabase.co') &&
  !supabaseAnonKey.includes('your-supabase-anon-key');

let cachedClient: SupabaseClient | null = null;
let runtimePromise: Promise<{ client: SupabaseClient | null; configured: boolean }> | null = null;

export function createBrowserSupabaseClient(
  overrideUrl?: string | null,
  overrideAnonKey?: string | null
) {
  if (cachedClient) return cachedClient;
  const u = (overrideUrl ?? supabaseUrl).trim();
  const k = (overrideAnonKey ?? supabaseAnonKey).trim();
  if (
    !u ||
    !k ||
    u.includes('your-project.supabase.co') ||
    k.includes('your-supabase-anon-key')
  ) {
    return null;
  }
  cachedClient = createBrowserClient(u, k);
  return cachedClient;
}

export async function resolveRuntimeSupabaseClient(): Promise<{
  client: SupabaseClient | null;
  configured: boolean;
}> {
  const direct = createBrowserSupabaseClient();
  if (direct) return { client: direct, configured: true };
  if (runtimePromise) return runtimePromise;

  runtimePromise = (async () => {
    try {
      const res = await fetch('/api/auth/config', { cache: 'no-store' });
      if (!res.ok) return { client: null, configured: false };
      const json = (await res.json()) as {
        configured: boolean;
        url: string | null;
        anonKey: string | null;
      };
      if (json.configured && json.url && json.anonKey) {
        return {
          client: createBrowserSupabaseClient(json.url, json.anonKey),
          configured: true,
        };
      }
    } catch {
      // ignore
    }
    return { client: null, configured: false };
  })();

  return runtimePromise;
}
