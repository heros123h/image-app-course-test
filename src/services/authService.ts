import type { User } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

export const NAME_MAX = 100;
export const PASSWORD_MIN = 8;

type AuthResult = { error: string | null; needsConfirmation?: boolean };

const NOT_CONFIGURED = 'Supabase chưa được cấu hình.';

/** Maps Supabase auth errors to Vietnamese messages. Never echoes raw server text. */
export function mapAuthError(err: unknown): string {
  if (err instanceof TypeError) return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  const e = (err ?? {}) as { code?: string; message?: string; status?: number };
  const code = e.code ?? '';
  const msg = (e.message ?? '').toLowerCase();

  if (code === 'invalid_credentials' || msg.includes('invalid login credentials'))
    return 'Email hoặc mật khẩu không đúng.';
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered'))
    return 'Email này đã được đăng ký. Hãy đăng nhập.';
  if (code === 'weak_password' || msg.includes('password should'))
    return `Mật khẩu quá yếu. Dùng ít nhất ${PASSWORD_MIN} ký tự, nên có chữ và số.`;
  if (code === 'email_not_confirmed') return 'Email chưa được xác nhận. Hãy kiểm tra hộp thư.';
  if (code === 'email_address_invalid' || msg.includes('invalid format')) return 'Email không hợp lệ.';
  if (code === 'signup_disabled') return 'Hiện đang tạm khóa đăng ký tài khoản mới.';
  if (code.startsWith('over_') || e.status === 429) return 'Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.';
  if (msg.includes('failed to fetch') || msg.includes('network'))
    return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

export async function signUp(input: { email: string; password: string; name: string }): Promise<AuthResult> {
  if (!supabase) return { error: NOT_CONFIGURED };
  try {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: { data: { name: input.name.trim().slice(0, NAME_MAX) } },
    });
    if (error) return { error: mapAuthError(error) };
    // With email confirmation on, Supabase returns a user with no identities for an existing email
    // (to avoid leaking which emails are registered) and no session for a new one.
    if (data.user && data.user.identities?.length === 0) return { error: 'Email này đã được đăng ký. Hãy đăng nhập.' };
    return { error: null, needsConfirmation: !data.session };
  } catch (err) {
    return { error: mapAuthError(err) };
  }
}

export async function signIn(input: { email: string; password: string }): Promise<AuthResult> {
  if (!supabase) return { error: NOT_CONFIGURED };
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: input.email.trim(),
      password: input.password,
    });
    return { error: error ? mapAuthError(error) : null };
  } catch (err) {
    return { error: mapAuthError(err) };
  }
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  // If the server call fails, still drop the local session so the UI logs out.
  if (error) await supabase.auth.signOut({ scope: 'local' });
}

export function displayName(user: User): string {
  const name = user.user_metadata?.name;
  if (typeof name === 'string' && name.trim()) return name.trim();
  return user.email?.split('@')[0] ?? 'Bạn';
}
