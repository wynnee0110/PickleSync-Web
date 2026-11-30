'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Shield } from 'lucide-react';
import { PickleMascot } from '@/components/ui/PickleMascot';
import { AuthForm } from '@/components/ui/AuthModal';
import { useAuth } from '@/components/providers/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/book');
    }
  }, [user, isLoading, router]);

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to PickleSync</span>
        </Link>

        <div className="rounded-3xl bg-white border border-slate-200 shadow-lg p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <PickleMascot size={36} />
            <div>
              <h1 className="text-xl font-black text-slate-950 tracking-tight">
                Player Account
              </h1>
              <p className="text-xs text-slate-500">
                Sign in or create an account to book courts faster
              </p>
            </div>
          </div>

          <AuthForm initialMode="signin" onSuccess={() => router.push('/book')} />

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Club administrator?</span>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
