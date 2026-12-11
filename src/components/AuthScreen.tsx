import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { authApi } from '../lib/api';
import type { AuthUser } from '../types';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUser) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setInfoMessage(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login(email.trim(), password, rememberMe);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.register(fullName.trim(), email.trim(), password, confirmPassword);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setInfoMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setMode('login');
    setError(null);
    setInfoMessage(null);
    setEmail('data_ninja@certitrack_ai');
    setPassword('CertiTrack#2026');
  };

  return (
    <div className="min-h-screen bg-[#071426] text-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand & Product Value Column */}
      <div className="lg:w-[48%] bg-[#0B1F3A] border-b lg:border-b-0 lg:border-r border-[#1E3A5F] p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-4">
            <img
              src="/assets/image/CertiTrack_AI_Certificate_c1fc3a8f.jpg"
              alt="CertiTrack AI emblem"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover border border-[#1E3A5F] shadow-[0_0_24px_rgba(6,182,212,0.2)]"
            />
            <div>
              <img
                src="/assets/image/CertiTrack_AI__Neon_Certificate_Scanner_9f176fca.png"
                alt="CertiTrack AI"
                referrerPolicy="no-referrer"
                className="h-8 sm:h-9 w-auto object-contain block mb-1 mix-blend-lighten"
              />
              <span className="text-sm text-[#94A3B8]">
                Certificate Intelligence & Ranking Workspace
              </span>
            </div>
          </div>

          <div className="mt-12 max-w-lg">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] leading-tight">
              Organize, classify, and rank every earned credential in one private vault.
            </h1>
            <p className="mt-4 text-base text-[#94A3B8] leading-relaxed">
              Upload multiple PDF or image certificates at once. CertiTrack AI extracts metadata,
              separates certificate type from technical difficulty, detects near-duplicates with
              TF-IDF cosine similarity, and exports structured Excel and CSV reports.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-[#1E3A5F] grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs font-medium text-[#22D3EE]">Automated Extraction</p>
            <p className="mt-1 text-sm text-[#94A3B8]">
              PDF parsing and local OCR for scanned credentials
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#22D3EE]">Difficulty Ranking</p>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Competition ranking strictly by Level 1–3 rigor
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#22D3EE]">Private Isolation</p>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Account-scoped storage and duplicate checking
            </p>
          </div>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-[#102A4C]/90 backdrop-blur-md border border-[#1E3A5F] rounded-2xl p-7 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
          {mode !== 'forgot' ? (
            <div className="flex items-center gap-1 p-1 bg-[#0B1F3A] border border-[#1E3A5F] rounded-xl mb-7">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${mode === 'login'
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${mode === 'register'
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
              >
                Create Account
              </button>
            </div>
          ) : (
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[#F8FAFC]">Reset your password</h2>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Enter the email address associated with your CertiTrack AI account.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/40 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-xl bg-[#06B6D4]/10 border border-[#06B6D4]/40 text-sm text-[#22D3EE]"
            >
              {infoMessage}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#F8FAFC]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#94A3B8] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[#1E3A5F] bg-[#071426] text-[#2563EB] focus:ring-[#3B82F6]"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-sm font-medium text-[#22D3EE] hover:text-[#3B82F6] transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-[0_0_20px_rgba(37,99,235,0.35)]"
              >
                {loading ? 'Signing in...' : 'Sign In'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-4 mt-4 border-t border-[#1E3A5F] flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="w-full py-2 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#071426] border border-[#1E3A5F] text-sm font-medium text-[#22D3EE] transition-colors flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Fill Demo Account Credentials
                </button>
                <p className="text-xs text-center text-[#94A3B8]">
                  New to CertiTrack AI?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="text-[#22D3EE] hover:underline font-medium"
                  >
                    Create a private account
                  </button>
                </p>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4" noValidate>
              <div>
                <label htmlFor="register-name" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="register-email" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="register-password" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#F8FAFC]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="register-confirm" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#F8FAFC]"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-[0_0_20px_rgba(37,99,235,0.35)]"
              >
                {loading ? 'Creating account...' : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4" noValidate>
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-medium text-[#F8FAFC] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#071426] border border-[#1E3A5F] text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/30"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {loading ? 'Submitting...' : 'Send Reset Instructions'}
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full py-2 px-4 text-sm text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
