import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { ASSETS } from '../data/careerData';
import type { AuthUser } from '../types';

interface AuthScreenProps {
  initialMode: 'register' | 'login';
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export function AuthScreen({ initialMode, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'register' | 'login'>(initialMode);

  // Registration (Mobile/Email -> OTP -> Create Password)
  const [regStep, setRegStep] = useState<'identifier' | 'otp' | 'password'>('identifier');
  const [identifier, setIdentifier] = useState('');
  const [normalizedIdentifier, setNormalizedIdentifier] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Login (Password Only)
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.accountExists) {
          setStatusMessage('This mobile number or email already has a password. You can log in directly.');
        }
        throw new Error(data.error || 'Could not send OTP.');
      }
      setNormalizedIdentifier(data.identifier);
      setPreviewOtp(data.previewOtp ?? null);
      setRegStep('otp');
      setStatusMessage(`One-time verification code sent to ${data.identifier}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: normalizedIdentifier || identifier,
          otp: otpInput,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Invalid OTP code.');
      }
      setVerificationToken(data.verificationToken);
      setRegStep('password');
      setStatusMessage('OTP verified. Now create a strong password for future password-only logins.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please enter the same password twice.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: normalizedIdentifier || identifier,
          password,
          verificationToken,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not create your password.');
      }
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier,
          password: loginPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to log in.');
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = (nextMode: 'register' | 'login') => {
    setMode(nextMode);
    setErrorMessage(null);
    setStatusMessage(null);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="rounded-[28px] clay-card p-6 sm:p-8 space-y-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3.5">
          <img
            src={ASSETS.logo}
            alt="MindPath logo"
            referrerPolicy="no-referrer"
            className="h-12 w-12 rounded-2xl object-cover shadow-md border border-white/80 shrink-0"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#221F3B] dark:text-[#F4F2FF]">
              MindPath
            </h1>
            <p className="text-xs sm:text-sm text-[#595375] dark:text-[#C2BCE0]">
              Secure student account · Verify with OTP &amp; log in with your password
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div
          role="group"
          aria-label="Account access mode"
          className="grid grid-cols-2 gap-2 rounded-2xl clay-inset p-1.5"
        >
          <button
            type="button"
            aria-pressed={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              mode === 'register'
                ? 'clay-btn-primary'
                : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
            }`}
          >
            Verify OTP &amp; Sign Up
          </button>
          <button
            type="button"
            aria-pressed={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`min-h-[44px] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              mode === 'login'
                ? 'clay-btn-primary'
                : 'text-[#595375] dark:text-[#C2BCE0] hover:text-[#221F3B] dark:hover:text-white'
            }`}
          >
            Login with Password
          </button>
        </div>

        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl clay-mint px-4 py-3 text-xs sm:text-sm font-medium text-[#11664C] dark:text-[#A7F3D0] flex items-start gap-2"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl clay-pink px-4 py-3 text-xs sm:text-sm font-semibold text-[#9F1239] dark:text-[#FECDD3]"
          >
            {errorMessage}
          </div>
        )}

        {mode === 'register' ? (
          <div className="space-y-5">
            {/* Step Progress */}
            <ol className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
              <li
                className={`rounded-xl py-2 px-2 ${
                  regStep === 'identifier'
                    ? 'clay-lavender text-[#221F3B] dark:text-white ring-2 ring-[#6F31E2]'
                    : 'clay-mint text-[#11664C] dark:text-[#A7F3D0]'
                }`}
              >
                1. Email / Mobile
              </li>
              <li
                className={`rounded-xl py-2 px-2 ${
                  regStep === 'otp'
                    ? 'clay-lavender text-[#221F3B] dark:text-white ring-2 ring-[#6F31E2]'
                    : regStep === 'password'
                    ? 'clay-mint text-[#11664C] dark:text-[#A7F3D0]'
                    : 'clay-inset text-[#595375] dark:text-[#C2BCE0]'
                }`}
              >
                2. Enter OTP
              </li>
              <li
                className={`rounded-xl py-2 px-2 ${
                  regStep === 'password'
                    ? 'clay-lavender text-[#221F3B] dark:text-white ring-2 ring-[#6F31E2]'
                    : 'clay-inset text-[#595375] dark:text-[#C2BCE0]'
                }`}
              >
                3. Set Password
              </li>
            </ol>

            {regStep === 'identifier' && (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label
                    htmlFor="auth-identifier"
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
                  >
                    <Mail className="h-4 w-4 text-[#6F31E2] dark:text-[#A78BFA]" aria-hidden="true" />
                    <span>Mobile number or Email ID</span>
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. student@college.edu or +919876543210"
                    autoComplete="username"
                    className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] placeholder:text-[#656082] dark:placeholder:text-[#A59EC6] focus:outline-none"
                  />
                  <p className="mt-1.5 text-xs text-[#595375] dark:text-[#C2BCE0]">
                    We’ll send a 6-digit one-time verification code (OTP) to confirm your contact before you create your password.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !identifier.trim()}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold disabled:opacity-50 transition-all"
                >
                  {isLoading ? 'Sending OTP...' : 'Send OTP'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            )}

            {regStep === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {previewOtp && (
                  <div className="rounded-2xl clay-lavender p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#6F31E2] dark:text-[#C4B5FD]">
                        Verification Inbox (One-Time Code)
                      </p>
                      <p className="mt-0.5 font-mono text-xl font-bold tracking-widest text-[#221F3B] dark:text-white tabular-nums">
                        {previewOtp}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtpInput(previewOtp)}
                      className="min-h-[40px] rounded-xl bg-white/90 dark:bg-[#2E2759] px-3.5 py-2 text-xs font-semibold text-[#6F31E2] dark:text-[#DDD6FE] hover:brightness-95 transition-all whitespace-nowrap"
                    >
                      Fill code
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-otp"
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
                  >
                    <KeyRound className="h-4 w-4 text-[#6F31E2] dark:text-[#A78BFA]" aria-hidden="true" />
                    <span>Enter 6-digit OTP sent to {normalizedIdentifier}</span>
                  </label>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit code"
                    className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 font-mono text-base tracking-widest text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRegStep('identifier');
                      setOtpInput('');
                      setErrorMessage(null);
                    }}
                    className="min-h-[44px] rounded-xl clay-inset px-4 py-2.5 text-xs font-semibold text-[#595375] dark:text-[#C2BCE0]"
                  >
                    Change contact
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading || otpInput.length !== 6}
                    className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl clay-btn-primary px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
                  >
                    {isLoading ? 'Verifying...' : 'Verify OTP'}
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}

            {regStep === 'password' && (
              <form onSubmit={handleCreatePassword} className="space-y-4">
                <div>
                  <label
                    htmlFor="create-password"
                    className="flex items-center gap-1.5 text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
                  >
                    <Lock className="h-4 w-4 text-[#6F31E2] dark:text-[#A78BFA]" aria-hidden="true" />
                    <span>Create your MindPath password</span>
                  </label>
                  <div className="relative">
                    <input
                      id="create-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters with a letter & number"
                      autoComplete="new-password"
                      className="min-h-[44px] w-full rounded-xl clay-inset pl-4 pr-11 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#595375] dark:text-[#C2BCE0]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
                  >
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none"
                  />
                </div>

                <p className="text-xs text-[#595375] dark:text-[#C2BCE0]">
                  Next time you open MindPath, you will sign in directly using only this password.
                </p>

                <button
                  type="submit"
                  disabled={isLoading || !password || !confirmPassword}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold disabled:opacity-50"
                >
                  {isLoading ? 'Securing account...' : 'Create Password & Enter MindPath'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
              >
                Mobile number or Email ID
              </label>
              <input
                id="login-identifier"
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="Enter your registered email or mobile number"
                autoComplete="username"
                className="min-h-[44px] w-full rounded-xl clay-inset px-4 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#221F3B] dark:text-[#F4F2FF] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your MindPath password"
                  autoComplete="current-password"
                  className="min-h-[44px] w-full rounded-xl clay-inset pl-4 pr-11 py-2.5 text-sm text-[#221F3B] dark:text-[#F4F2FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[#595375] dark:text-[#C2BCE0]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !loginIdentifier.trim() || !loginPassword}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl clay-btn-primary px-5 py-3 text-sm font-semibold disabled:opacity-50"
            >
              {isLoading ? 'Signing in...' : 'Login with Password'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
