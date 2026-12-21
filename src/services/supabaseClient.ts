import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase config comes from VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY (.env, git-ignored).
 * The publishable key is public by design: data is protected by Row Level Security.
 */
function resolveConfig(): { url: string | null; key: string | null; error: string | null } {
  const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  if (!rawUrl || !key) {
    return {
      url: null,
      key: null,
      error:
        'Chưa cấu hình Supabase. Hãy đặt VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY trong .env (hoặc Environment Variables trên Vercel), rồi khởi động lại.',
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { url: null, key: null, error: 'VITE_SUPABASE_URL không phải URL hợp lệ.' };
  }
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    return { url: null, key: null, error: 'VITE_SUPABASE_URL phải dùng https://.' };
  }
  if (parsed.username || parsed.password) {
    return { url: null, key: null, error: 'VITE_SUPABASE_URL không được chứa thông tin đăng nhập.' };
  }
  return { url: parsed.origin, key, error: null };
}

const CONFIG = resolveConfig();

/** Returns a Vietnamese configuration error, or null when Supabase is usable. */
export function getSupabaseConfigError(): string | null {
  return CONFIG.error;
}

/** null when the config is missing or invalid (see getSupabaseConfigError). */
export const supabase: SupabaseClient | null =
  CONFIG.url && CONFIG.key
    ? createClient(CONFIG.url, CONFIG.key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;
