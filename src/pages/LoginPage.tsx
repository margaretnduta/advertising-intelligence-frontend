import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, User as UserIcon } from 'lucide-react';
import { ApiError } from '../api/client';
import { BrandLogo } from '../components/layout/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { isAdminRole } from '../utils/formatters';

export function LoginPage() {
  const { isAuthenticated, isAdmin, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (isAuthenticated) {
    return (
      <Navigate
        to={isAdmin ? '/admin/dashboard' : '/employee/dashboard'}
        replace
      />
    );
  }

  const fromState = location.state as { from?: { pathname?: string } } | null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await signIn({
        username: username.trim(),
        password,
      });

      const defaultDest = isAdminRole(signedInUser.role)
        ? '/admin/dashboard'
        : '/employee/dashboard';

      const requestedPath = fromState?.from?.pathname;
      const canUseRequested =
        requestedPath &&
        ((isAdminRole(signedInUser.role) && requestedPath.startsWith('/admin')) ||
          (!isAdminRole(signedInUser.role) && requestedPath.startsWith('/employee')));

      navigate(canUseRequested ? requestedPath : defaultDest, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.errors) {
          setFieldErrors(err.errors);
        }
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please verify your credentials and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const usernameFieldError = fieldErrors.username?.[0];

  return (
    <div className="min-h-screen bg-[#EDF3FF] flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-[#3979EF]/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#7FB0FF]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="flex justify-center mb-7">
          <BrandLogo />
        </div>

        <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_12px_36px_rgba(23,36,58,0.06)] p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-[22px] font-semibold text-[#17243A] tracking-tight">
              Sign in to workspace
            </h1>
            <p className="text-[13.5px] text-[#718096] mt-1">
              Enter your assigned username and password to access your dashboard.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#DC5656]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-[13px] font-medium text-[#17243A] mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[14px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 transition-all"
                />
              </div>
              {usernameFieldError && (
                <p className="text-[12px] text-[#DC5656] mt-1">
                  {usernameFieldError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[13px] font-medium text-[#17243A] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E5EAF2] bg-white text-[14px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#718096] hover:text-[#17243A] p-1 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password?.[0] && (
                <p className="text-[12px] text-[#DC5656] mt-1">
                  {fieldErrors.password[0]}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#3979EF] text-white text-[14px] font-semibold hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E5EAF2]">
            <p className="text-[12px] text-[#718096] leading-relaxed text-center">
              Accounts are provisioned exclusively by an administrator. Contact management if you need login credentials or account activation.
            </p>
          </div>
        </div>

        <p className="text-center text-[12px] text-[#718096] mt-5">
          Advertising Intelligence &amp; Marketing Tracker
        </p>
      </div>
    </div>
  );
}
