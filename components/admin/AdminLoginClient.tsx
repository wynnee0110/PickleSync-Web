'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
  Building2,
} from 'lucide-react';
import { PickleMascot } from '@/components/ui/PickleMascot';
import { useAuth } from '@/components/providers/AuthProvider';

export function AdminLoginClient() {
  const router = useRouter();
  const { user, isAdmin, isLoading: isAuthLoading, signInWithPassword, signOut } = useAuth();

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // UI States
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const errorSummaryRef = useRef<HTMLDivElement>(null);

  // Redirect automatically if already signed in as an admin
  useEffect(() => {
    if (!isAuthLoading && user && isAdmin) {
      router.replace('/admin');
    }
  }, [isAuthLoading, user, isAdmin, router]);

  const validateForm = () => {
    let isValid = true;
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);

    if (!email.trim()) {
      setEmailError('Please enter your administrator email address');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    }

    if (!password) {
      setPasswordError('Please enter your password');
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      isValid = false;
    }

    if (!isValid) {
      setFormError('Please resolve the errors highlighted below.');
      setTimeout(() => errorSummaryRef.current?.focus(), 50);
    }

    return isValid;
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setFormError(null);

    try {
      const res = await signInWithPassword(email, password);
      if (res.error) {
        setFormError(res.error);
        setTimeout(() => errorSummaryRef.current?.focus(), 50);
        return;
      }

      if (!res.isAdmin) {
        await signOut();
        setFormError(
          'This account does not have administrator privileges. Grant the "admin" role in Supabase (profiles table or app_metadata) or add the email to NEXT_PUBLIC_ADMIN_EMAILS.'
        );
        setTimeout(() => errorSummaryRef.current?.focus(), 50);
        return;
      }

      setIsSuccess(true);
      router.replace('/admin');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafd] flex flex-col justify-between selection:bg-[#c2e7ff] selection:text-[#001d35]">
      {/* Top Navigation */}
      <header className="w-full border-b border-[#dadce0]/70 bg-white/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-medium text-[#444746] hover:text-[#1f1f1f] transition-colors rounded-lg px-2.5 py-1.5 hover:bg-[#f1f3f4]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Main Website</span>
            <span className="sm:hidden">Exit</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <PickleMascot size={26} className="drop-shadow-xs" />
            <span className="text-base font-bold text-[#1f1f1f] tracking-tight">
              Pickle<span className="text-[#0b57d0]">Sync</span>
            </span>
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#e8f0fe] text-[#0b57d0] border border-[#d2e3fc]">
              Console Admin
            </span>
          </div>

          <Link
            href="/login"
            className="text-xs font-medium text-[#0b57d0] hover:underline px-3 py-1.5"
          >
            Player Sign In
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Panel */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-3xl bg-linear-to-b from-[#0f172a] via-[#1e293b] to-[#0f172a] p-8 text-white shadow-xl relative overflow-hidden border border-slate-700/60">
            <div className="absolute -top-16 -right-16 w-56 h-56 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Supabase Auth Protected</span>
              </div>

              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white leading-tight">
                  Club Console <br />
                  <span className="text-transparent bg-clip-text bg-linear-to-r from-emerald-400 via-teal-300 to-blue-400">
                    Operations Portal
                  </span>
                </h1>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                  Sign in with your authorized administrator account to manage courts, bookings, notifications, and club revenue.
                </p>
              </div>
            </div>

            <div className="relative z-10 pt-6 border-t border-white/10 space-y-2 text-xs text-slate-400">
              <div className="flex items-center gap-2 text-slate-300 font-medium">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>Role-Based Access Control</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal">
                Only accounts with the administrator role can access `/admin` operations.
              </p>
            </div>
          </div>

          {/* Right Panel: Sign-In Form */}
          <div className="col-span-1 lg:col-span-7 flex flex-col justify-center">
            <div className="bg-white rounded-3xl border border-[#dadce0] shadow-[0_12px_40px_-15px_rgba(15,23,42,0.08)] p-6 sm:p-10">
              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-2xl font-bold text-[#1f1f1f] tracking-tight">
                    Sign in to Club Console
                  </h2>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f1f3f4] text-[#444746] text-xs font-medium shrink-0">
                    <Building2 className="h-3.5 w-3.5 text-[#0b57d0]" />
                    <span>Admin Only</span>
                  </div>
                </div>
                <p className="text-sm text-[#444746]">
                  Enter your Supabase administrator email and password to continue.
                </p>
              </div>

              {/* Error Alert */}
              {formError && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  className="mb-6 rounded-2xl bg-[#fce8e6] border border-[#f5b7b1] p-4 text-[#ba1a1a] focus:outline-hidden focus:ring-2 focus:ring-[#ba1a1a]"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-[#ba1a1a]" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold">Sign-In Failed</h3>
                      <p className="text-xs leading-relaxed text-[#5c0e0e]">{formError}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Success Alert */}
              {isSuccess && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mb-6 rounded-2xl bg-[#e6f4ea] border border-[#a8dab5] p-4 text-[#137333] flex items-center gap-3"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#137333]" />
                  <div>
                    <h3 className="text-sm font-bold">Signed In</h3>
                    <p className="text-xs text-[#0f5323]">Opening Club Console dashboard...</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleCredentialsSubmit} noValidate className="space-y-5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-[#1f1f1f] uppercase tracking-wide mb-1.5"
                  >
                    Admin Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#747775]">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      required
                      disabled={isLoading || isSuccess}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailError) setEmailError(null);
                      }}
                      aria-invalid={!!emailError}
                      placeholder="admin@picklesync.com"
                      className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border bg-white text-[#1f1f1f] transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:ring-offset-2 ${
                        emailError
                          ? 'border-[#ba1a1a] focus-visible:ring-[#ba1a1a]'
                          : 'border-[#dadce0] hover:border-[#747775]'
                      }`}
                    />
                  </div>
                  {emailError && (
                    <p className="mt-1.5 text-xs text-[#ba1a1a] font-medium flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {emailError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-[#1f1f1f] uppercase tracking-wide mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#747775]">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      disabled={isLoading || isSuccess}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                      }}
                      aria-invalid={!!passwordError}
                      placeholder="Enter your password"
                      className={`w-full pl-10 pr-11 py-2.5 text-sm rounded-xl border bg-white text-[#1f1f1f] transition-all focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0b57d0] focus-visible:ring-offset-2 ${
                        passwordError
                          ? 'border-[#ba1a1a] focus-visible:ring-[#ba1a1a]'
                          : 'border-[#dadce0] hover:border-[#747775]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#747775] hover:text-[#1f1f1f] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {passwordError && (
                    <p className="mt-1.5 text-xs text-[#ba1a1a] font-medium flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {passwordError}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading || isSuccess}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#0b57d0] hover:bg-[#0842a0] active:bg-[#052d70] text-white font-semibold text-sm shadow-sm transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Signing In...</span>
                      </>
                    ) : isSuccess ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Redirecting...</span>
                      </>
                    ) : (
                      <>
                        <span>Sign In to Console</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-[#dadce0] bg-white py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-[#747775]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} PickleSync. All rights reserved.</span>
          <span className="text-[11px] text-[#444746]">
            Authorized club administrators only.
          </span>
        </div>
      </footer>
    </div>
  );
}
