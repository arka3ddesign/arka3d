import { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { SITE_CONFIG } from '../../data/siteConfig';
import { useAuth } from '../context/AuthContext';
import { useAdminMeta } from '../hooks/useAdminMeta';

export function AdminResetPasswordPage() {
  useAdminMeta('Reset Password | Arka 3D Design');
  const navigate = useNavigate();
  const { user, loading, isConfigured, updatePassword, clearPasswordRecovery } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters (8+ characters recommended).');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error } = await updatePassword(newPassword);
    setSubmitting(false);

    if (error) {
      setErrorMessage(error);
      return;
    }
    setUpdated(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4 text-[#1F1F1F]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#D9D0C1] border-t-[#B08D57]" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5C5852]">
            Verifying Recovery Session
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#FAF7F2] px-4 py-10 text-[#1F1F1F] sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/admin/login"
          onClick={() => clearPasswordRecovery()}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C5852] transition-colors hover:text-[#1F1F1F]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Admin Sign In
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

        <h1 className="mt-7 font-serif text-2xl font-medium text-[#1F1F1F]">Set New Password</h1>

        {updated ? (
          <div className="mt-5 space-y-5">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-[#8A9A86]/50 bg-[#8A9A86]/15 px-4 py-3 text-xs leading-relaxed font-medium text-[#2F3B2D]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Your studio admin password has been updated.</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/admin', { replace: true })}
              className="inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
            >
              Continue to Studio Dashboard
            </button>
          </div>
        ) : !user || !isConfigured ? (
          <div className="mt-5 space-y-5">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed font-medium text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                This password reset link is invalid or has expired. Request a fresh recovery link
                from the sign-in screen.
              </span>
            </div>

            <Link
              to="/admin/login"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-1.5 text-sm text-[#5C5852]">
              Updating password for <strong className="text-[#1F1F1F]">{user.email}</strong>.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="new-password"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="new-password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-[#D9D0C1] bg-[#FAF7F2]/60 py-3 pr-11 pl-4 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    className="absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#5C5852] hover:bg-[#EAE2D3]"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5852]"
                >
                  Confirm New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xl border border-[#D9D0C1] bg-[#FAF7F2]/60 py-3 pr-11 pl-4 text-sm text-[#1F1F1F] placeholder:text-[#9E978B] focus:border-[#B08D57] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide confirmed password' : 'Show confirmed password'}
                    className="absolute top-1/2 right-3 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#5C5852] hover:bg-[#EAE2D3]"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#1F1F1F] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#FAF7F2] transition-colors hover:bg-[#33312E] disabled:cursor-not-allowed disabled:opacity-55"
              >
                {submitting ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{submitting ? 'Updating Password...' : 'Update Password'}</span>
              </button>
            </form>
          </>
        )}
      </div>

      <p className="text-center text-xs text-[#6B665E]">
        Protected Studio Area · Indexed Search Disabled
      </p>
    </div>
  );
}
