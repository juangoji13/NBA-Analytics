import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

export const isSupabaseConfigured =
  Boolean(supabaseUrl && supabaseAnonKey) &&
  !supabaseUrl.includes('your-project.supabase.co') &&
  !supabaseAnonKey.includes('your-supabase-anon-key');

export function createBrowserSupabaseClient(
  overrideUrl?: string | null,
  overrideAnonKey?: string | null
) {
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
  return createBrowserClient(u, k);
}

export async function resolveRuntimeSupabaseClient() {
  const direct = createBrowserSupabaseClient();
  if (direct) return { client: direct, configured: true };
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
}
