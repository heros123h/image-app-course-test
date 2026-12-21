import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Logo } from './Header';
import { NAME_MAX, PASSWORD_MIN, signIn, signUp } from '../services/authService';

type Mode = 'login' | 'signup';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputCls =
  'h-12 w-full rounded-full border border-pill bg-white px-5 text-[15px] text-black outline-none transition placeholder:text-muted focus:border-black disabled:opacity-60';

interface AuthPageProps {
  configError: string | null;
}

export default function AuthPage({ configError }: AuthPageProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isSignup = mode === 'signup';
  const disabled = submitting || Boolean(configError);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
    setPassword('');
    setConfirm('');
  }

  function validate(): string | null {
    if (isSignup) {
      const n = name.trim();
      if (!n) return 'Vui lòng nhập họ tên.';
      if (n.length > NAME_MAX) return `Họ tên tối đa ${NAME_MAX} ký tự.`;
    }
    if (!EMAIL_RE.test(email.trim())) return 'Email không hợp lệ.';
    if (!password) return 'Vui lòng nhập mật khẩu.';
    if (isSignup) {
      if (password.length < PASSWORD_MIN) return `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`;
      if (password !== confirm) return 'Mật khẩu nhập lại không khớp.';
    }
    return null;
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (disabled) return;
    const invalid = validate();
    setInfo(null);
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    setSubmitting(true);
    const res = isSignup ? await signUp({ email, password, name }) : await signIn({ email, password });
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    // On success the auth listener swaps this page for the app. Only the
    // "confirm your email" case (if enabled in Supabase) stays here.
    if (res.needsConfirmation) {
      setInfo('Đăng ký thành công. Hãy mở email để xác nhận tài khoản, rồi đăng nhập.');
      switchModeKeepInfo();
    }
  }

  function switchModeKeepInfo() {
    setMode('login');
    setPassword('');
    setConfirm('');
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => switchMode(m)}
      className={`h-10 flex-1 rounded-full text-[14px] font-bold transition ${
        mode === m ? 'bg-black text-white' : 'text-black hover:bg-surface-soft'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex min-h-screen flex-col bg-surface-soft">
      <header className="border-b border-hairline bg-white">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center px-4 md:px-6">
          <Logo />
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-10 md:items-center">
        <div className="w-full max-w-[420px] animate-fade-in rounded-[14px] bg-white p-6 shadow-sm md:p-8">
          <h1 className="text-[26px] font-bold tracking-tight text-black">
            {isSignup ? 'Tạo tài khoản' : 'Đăng nhập'}
          </h1>
          <p className="mt-1 text-[14px] text-muted">
            {isSignup ? 'Đăng ký để dùng Phòng thử đồ AI.' : 'Chào mừng bạn quay lại Phòng thử đồ AI.'}
          </p>

          <div role="tablist" className="mt-6 flex gap-1 rounded-full border border-pill p-1">
            {tab('login', 'Đăng nhập')}
            {tab('signup', 'Đăng ký')}
          </div>

          {configError && (
            <div role="alert" className="mt-5 rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-danger">
              {configError}
            </div>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-3">
            {isSignup && (
              <label className="flex flex-col gap-1.5">
                <span className="pl-2 text-[13px] font-semibold text-black">Họ tên</span>
                <input
                  className={inputCls}
                  type="text"
                  name="name"
                  autoComplete="name"
                  maxLength={NAME_MAX}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={disabled}
                  placeholder="Nguyễn Văn A"
                />
              </label>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="pl-2 text-[13px] font-semibold text-black">Email</span>
              <input
                className={inputCls}
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={disabled}
                placeholder="ban@email.com"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="pl-2 text-[13px] font-semibold text-black">Mật khẩu</span>
              <div className="relative">
                <input
                  className={`${inputCls} pr-12`}
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={disabled}
                  placeholder={isSignup ? `Ít nhất ${PASSWORD_MIN} ký tự` : '••••••••'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-soft hover:text-black"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            {isSignup && (
              <label className="flex flex-col gap-1.5">
                <span className="pl-2 text-[13px] font-semibold text-black">Nhập lại mật khẩu</span>
                <input
                  className={inputCls}
                  type={showPassword ? 'text' : 'password'}
                  name="confirm-password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  disabled={disabled}
                />
              </label>
            )}

            {error && (
              <p role="alert" className="rounded-[10px] bg-red-50 px-4 py-2.5 text-[13px] text-danger">
                {error}
              </p>
            )}
            {info && (
              <p role="status" className="rounded-[10px] bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-700">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={disabled}
              className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-black text-[15px] font-bold text-white transition hover:bg-accent disabled:opacity-50 disabled:hover:bg-black"
            >
              {submitting && <Loader2 size={18} className="animate-spin" />}
              {isSignup ? 'Đăng ký' : 'Đăng nhập'}
            </button>
          </form>

          <p className="mt-5 text-center text-[13px] text-muted">
            {isSignup ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
            <button
              type="button"
              onClick={() => switchMode(isSignup ? 'login' : 'signup')}
              className="font-bold text-accent hover:underline"
            >
              {isSignup ? 'Đăng nhập' : 'Đăng ký ngay'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
