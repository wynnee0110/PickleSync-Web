'use client';

import React, { useState } from 'react';
import { PickleMascot } from '@/components/ui/PickleMascot';
import {
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  ChevronDown,
  Shield,
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';
import { useBooking } from '@/components/providers/BookingProvider';

interface NavbarProps {
  bookingCount: number;
  onOpenMyBookings: () => void;
  onScrollToSection: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  bookingCount,
  onOpenMyBookings,
  onScrollToSection,
}) => {
  const { user, profile, isAdmin, isLoading, openAuthModal, signOut } = useAuth();
  const { showToast } = useBooking();
  const [menuOpen, setMenuOpen] = useState(false);

  const displayName = profile?.fullName || user?.email?.split('@')[0] || 'Account';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || 'U';

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    showToast('Signed out of your account');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white/95 backdrop-blur-md transition-all">
      <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 relative">
        {/* Brand Logo with Pickle Mascot */}
        <div
          onClick={() => onScrollToSection('hero')}
          className="flex items-center gap-2.5 cursor-pointer group select-none"
        >
          <PickleMascot size={34} className="transition-transform group-hover:scale-105" />
          <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-950">
            PickleSync
          </span>
        </div>

        {/* Center Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-8 md:absolute md:left-1/2 md:-translate-x-1/2">
          <Link
            href="/book"
            className="text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors"
          >
            Book Court
          </Link>
          <button
            onClick={() => onScrollToSection('memberships')}
            className="text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors cursor-pointer"
          >
            Memberships
          </button>
          <Link
            href={isAdmin ? '/admin' : '/admin/login'}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-950 transition-colors"
          >
            <LayoutDashboard className="h-4 w-4 text-slate-400" />
            Admin
          </Link>
        </nav>

        {/* Right CTA Area */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {/* Active Passes Indicator */}
          {bookingCount > 0 && (
            <button
              onClick={onOpenMyBookings}
              className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
              title="View your active reservations"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>
                {bookingCount}{' '}
                <span className="hidden sm:inline">Pass{bookingCount > 1 ? 'es' : ''}</span>
              </span>
            </button>
          )}

          {/* Account Menu / Sign In */}
          {!isLoading && user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 pl-1.5 pr-2.5 py-1 transition-colors cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2563eb] text-white text-xs font-bold">
                  {initials}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate text-xs font-semibold text-slate-900">
                  {displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white shadow-xl p-2 z-40">
                    <div className="px-3 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-950 truncate">{displayName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>

                    <div className="py-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenMyBookings();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <CalendarCheck className="h-3.5 w-3.5 text-slate-500" />
                        <span>My Bookings</span>
                      </button>

                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          <Shield className="h-3.5 w-3.5 text-blue-600" />
                          <span>Admin Console</span>
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="text-xs sm:text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer px-2 py-1"
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => openAuthModal('signup')}
                className="rounded-xl bg-[#2563eb] px-3.5 sm:px-5 py-2 sm:py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#1d4ed8] active:scale-95 transition-all shadow-sm cursor-pointer"
              >
                JOIN CLUB
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
