import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../context/AuthContext';
import { useAdminMeta } from '../hooks/useAdminMeta';

type LoginViewMode = 'login' | 'forgot';

export function AdminLoginPage() {
  useAdminMeta('Admin Sign In | Arka 3D Design');
  const { user, loading, isConfigured, passwordRecovery, signIn, requestPasswordReset } =
    useAuth();
  const location = useLocation();

  const [mode, setMode] = useState<LoginViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  if (!loading && user) {
    if (passwordRecovery) {
      return <Navigate to="/admin/reset-password" replace />;
    }
    const redirectTo =
      (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin';
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (nextMode: LoginViewMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setResetSentTo(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setErrorMessage('Enter a valid studio admin email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Enter your password.');
      return;
    }

    setSubmitting(true);
    const { error } = await signIn(trimmedEmail, password);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setResetSentTo(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setErrorMessage('Enter your studio admin email address.');
      return;
    }

    setSubmitting(true);
    const { error } = await requestPasswordReset(trimmedEmail);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }
    setResetSentTo(trimmedEmail);
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#FAF7F2] px-4 py-10 text-[#1F1F1F] sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5852] transition-colors hover:text-[#1F1F1F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Public Website
        </Link>
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-3xl border border-[#E4DDD0] bg-white p-7 shadow-[0_24px_60px_-34px_rgba(31,31,31,0.18)] sm:p-9">
        <div className="flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt=""
            aria-hidden="true"
            className="h-10 w-10 shrink-0 rounded-lg"
          />
          <div className="leading-none">
            <span className="block font-serif text-lg font-semibold tracking-[0.22em]">
              {SITE_CONFIG.wordmarkMain}
            </span>
            <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.32em] text-[#8D6D3B]">
              {SITE_CONFIG.wordmarkSub} · Admin
            </span>
          </div>
        </div>

        <h1 className="mt-7 font-serif text-2xl font-medium text-[#1F1F1F]">
          {mode === 'login' ? 'Studio Sign In' : 'Reset Password'}
        </h1>
        <p className="mt-1.5 text-sm text-[#5C5852]">
          {mode === 'login'
            ? 'Manage Selected Portfolio projects and Client Perspectives.'
            : 'Enter your studio admin email and we will send a password recovery link.'}
        </p>

        {!isConfigured && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
          >
            <p className="font-semibold">Supabase environment variables missing</p>
            <p className="mt-1">
              Copy <code>.env.example</code> to <code>.env</code>, set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then run{' '}
              <code>supabase-setup.sql</code> and create an admin user in Supabase Auth.
            </p>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {resetSentTo && mode === 'forgot' && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#8A9A86]/50 bg-[#8A9A86]/15 px-4 py-3 text-xs leading-relaxed font-medium text-[#2F3B2D]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Recovery link sent to <strong>{resetSentTo}</strong>. Open the link in your inbox
              (or spam folder) to set a new password.
            </span>
          </div>
        )}

        {mode === 'login' ? (
          <form
            key="login-form"
            onSubmit={(e) => void handleLoginSubmit(e)}
            noValidate
            className="mt-6 space-y-4"
          >
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
              >
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="studio@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="cursor-pointer text-xs font-medium text-[#8D6D3B] underline-offset-4 transition-colors hover:text-[#1F1F1F] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-[#D9D0C1] bg-[#FAF7F2]/60 py-3 pr-11 pl-4 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#5C5852] hover:bg-[#EAE2D3]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{submitting ? 'Signing In...' : 'Sign In to Studio Admin'}</span>
            </button>
          </form>
        ) : (
          <div key="forgot-panel" className="mt-6 space-y-4">
            <form
              key="forgot-form"
              onSubmit={(e) => void handleResetSubmit(e)}
              noValidate
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Admin Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="studio@example.com"
                  className="mt-1.5 w-full rounded-xl border border-[#D9D0C1] bg-[#FAF7F2]/60 px-4 py-3 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {submitting ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{submitting ? 'Sending Reset Link...' : 'Send Reset Link'}</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#D9D0C1] bg-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#1F1F1F] transition-colors hover:bg-[#FAF7F2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Sign In</span>
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-xs text-[#6B665E]">
        Protected Studio Area · Indexed Search Disabled
      </p>
    </div>
  );
}
