import { Loader2 } from 'lucide-react';
import App from './App';
import AuthPage from './components/AuthPage';
import { useAuth } from './hooks/useAuth';
import { displayName, signOut } from './services/authService';
import { getSupabaseConfigError } from './services/supabaseClient';

const SUPABASE_CONFIG_ERROR = getSupabaseConfigError();

/** Shows the login/sign-up page until there is a Supabase session, then the studio. */
export default function AuthGate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Đang tải">
        <Loader2 size={28} className="animate-spin text-muted" />
      </div>
    );
  }

  if (!user) return <AuthPage configError={SUPABASE_CONFIG_ERROR} />;

  // key: a different user gets a fresh App (state and ObjectURLs are cleaned up on unmount).
  return <App key={user.id} userName={displayName(user)} onSignOut={signOut} />;
}
