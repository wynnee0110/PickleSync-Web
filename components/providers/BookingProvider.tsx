'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { BookingReservation } from '@/types/booking';
import { fetchBookingsFromAPI, cancelBookingAPI } from '@/lib/api/client';
import { useAuth } from '@/components/providers/AuthProvider';

interface BookingContextValue {
  bookings: BookingReservation[];
  addBooking: (reservation: BookingReservation) => void;
  cancelBooking: (bookingId: string) => Promise<void>;
  refreshBookings: () => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  myBookingsDrawerOpen: boolean;
  setMyBookingsDrawerOpen: (open: boolean) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within BookingProvider');
  return ctx;
}

const GENERIC_PLACEHOLDER_NAMES = new Set([
  'you (host)',
  'guest player',
  'member',
  'guest',
]);

function belongsToCurrentUser(
  booking: BookingReservation,
  userEmail: string | undefined,
  fullName: string | undefined
): boolean {
  if (booking.status === 'cancelled') return false;

  const identifiers = [userEmail, fullName]
    .map((v) => v?.trim().toLowerCase())
    .filter((v): v is string => Boolean(v) && !GENERIC_PLACEHOLDER_NAMES.has(v!));

  if (identifiers.length === 0) return false;

  return booking.playerNames.some((name) => {
    const normalized = name.trim().toLowerCase();
    return identifiers.includes(normalized);
  });
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, isLoading: isAuthLoading } = useAuth();
  const [bookings, setBookings] = useState<BookingReservation[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [myBookingsDrawerOpen, setMyBookingsDrawerOpen] = useState(false);

  const userEmail = user?.email;
  const profileFullName = profile?.fullName;

  const refreshBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      return;
    }
    const live = await fetchBookingsFromAPI();
    setBookings(live.filter((b) => belongsToCurrentUser(b, userEmail, profileFullName)));
  }, [user, userEmail, profileFullName]);

  // Sync only the signed-in user's own active bookings
  useEffect(() => {
    if (isAuthLoading) return;
    let isMounted = true;

    async function loadUserBookings() {
      if (!user) {
        if (isMounted) setBookings([]);
        return;
      }
      const live = await fetchBookingsFromAPI();
      if (isMounted) {
        setBookings(live.filter((b) => belongsToCurrentUser(b, userEmail, profileFullName)));
      }
    }

    loadUserBookings();
    return () => {
      isMounted = false;
    };
  }, [isAuthLoading, user, userEmail, profileFullName]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const addBooking = useCallback((reservation: BookingReservation) => {
    setBookings((prev) => [
      reservation,
      ...prev.filter((b) => b.bookingId !== reservation.bookingId),
    ]);
  }, []);

  const cancelBooking = useCallback(async (bookingId: string) => {
    setBookings((prev) => prev.filter((b) => b.bookingId !== bookingId));
    await cancelBookingAPI(bookingId);
  }, []);

  return (
    <BookingContext.Provider
      value={{
        bookings,
        addBooking,
        cancelBooking,
        refreshBookings,
        toastMessage,
        showToast,
        myBookingsDrawerOpen,
        setMyBookingsDrawerOpen,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}
