'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldAlert, LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useBooking } from '@/components/providers/BookingProvider';
import { Court, BookingReservation } from '@/types/booking';
import {
  NavId,
  TimeframeOption,
  BookingFilterTab,
  CourtStatus,
  CombinedBookingItem,
  ReservationFormData,
  AdminNotification,
  WeeklyRevenueItem,
  MemberOnline,
} from './types';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { AdminSubheader } from './AdminSubheader';
import { AdminMetricsSection } from './sections/AdminMetricsSection';
import { AdminAnalyticsSection } from './sections/AdminAnalyticsSection';
import { AdminCourtsSection } from './sections/AdminCourtsSection';
import { AdminBookingsSection } from './sections/AdminBookingsSection';
import { AdminMembersSection } from './sections/AdminMembersSection';
import { AdminQuickActionsSection } from './sections/AdminQuickActionsSection';
import { NewReservationModal } from './modals/NewReservationModal';
import { CourtStatusModal } from './modals/CourtStatusModal';
import {
  createBookingAPI,
  cancelBookingAPI,
  fetchAdminCourtsFromAPI,
  fetchAdminBookingsFromAPI,
  fetchAdminNotificationsFromAPI,
  markAllAdminNotificationsReadAPI,
  updateCourtStatusAPI,
} from '@/lib/api/client';
import { formatCurrentDate } from '@/lib/courtAvailability';

const AVATAR_COLORS = [
  'bg-[#d2e3fc] text-[#0b57d0]',
  'bg-[#ceead6] text-[#137333]',
  'bg-[#feefc3] text-[#b06000]',
  'bg-[#f3e8fd] text-[#7c3aed]',
  'bg-[#fad2cf] text-[#c5221f]',
  'bg-[#e8eaed] text-[#3c4043]',
];

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseBookingDate(dateStr: string): Date | null {
  const trimmed = dateStr.trim();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (trimmed === 'Today') return today;
  if (trimmed === 'Tomorrow') {
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return tomorrow;
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  return null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'PL';
}

export function AdminDashboardClient() {
  const router = useRouter();
  const { user, profile, isAdmin, isLoading: isAuthLoading, signOut } = useAuth();
  const { addBooking, refreshBookings, showToast } = useBooking();

  // Navigation & Shell State
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavId>('Dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [timeframe, setTimeframe] = useState<TimeframeOption>('Today');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState('Loading...');

  // Live Backend Data State (zero mock defaults)
  const [courtsList, setCourtsList] = useState<Court[]>([]);
  const [adminBookings, setAdminBookings] = useState<BookingReservation[]>([]);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);

  // Filter States
  const [courtStatusFilter, setCourtStatusFilter] = useState<string>('all');
  const [bookingFilterTab, setBookingFilterTab] = useState<BookingFilterTab>('all');

  // Modals State
  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [defaultCourtIdForBooking, setDefaultCourtIdForBooking] = useState<string>('');
  const [isCourtStatusModalOpen, setIsCourtStatusModalOpen] = useState(false);
  const [selectedCourtForStatus, setSelectedCourtForStatus] = useState<Court | null>(null);

  const loadDashboardData = useCallback(async (notify = false) => {
    setIsRefreshing(true);
    try {
      const [liveCourts, liveBookings, liveNotifications] = await Promise.all([
        fetchAdminCourtsFromAPI(),
        fetchAdminBookingsFromAPI(),
        fetchAdminNotificationsFromAPI(),
      ]);
      setCourtsList(liveCourts);
      setAdminBookings(liveBookings);
      setNotifications(liveNotifications);
      setLastRefreshed(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      if (notify) {
        showToast('Dashboard refreshed with latest club data');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [showToast]);

  // Protect /admin route: redirect unauthenticated visitors to /admin/login
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace('/admin/login');
    }
  }, [isAuthLoading, user, router]);

  useEffect(() => {
    if (isAuthLoading || !user || !isAdmin) return;
    let isMounted = true;
    async function initDashboard() {
      const [liveCourts, liveBookings, liveNotifications] = await Promise.all([
        fetchAdminCourtsFromAPI(),
        fetchAdminBookingsFromAPI(),
        fetchAdminNotificationsFromAPI(),
      ]);
      if (!isMounted) return;
      setCourtsList(liveCourts);
      setAdminBookings(liveBookings);
      setNotifications(liveNotifications);
      setLastRefreshed(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }
    initDashboard();
    return () => {
      isMounted = false;
    };
  }, [isAuthLoading, user, isAdmin]);

  // Court counts & metrics
  const totalCourts = courtsList.length;
  const availableCourts = courtsList.filter((c) => c.status === 'available').length;
  const inPlayCourts = courtsList.filter((c) => c.status === 'in_play').length;
  const reservedCourts = courtsList.filter((c) => c.status === 'reserved').length;
  const maintenanceCourts = courtsList.filter((c) => c.status === 'maintenance').length;
  const activeCourtsCount = inPlayCourts + reservedCourts;
  const occupancyPercent =
    totalCourts > 0 ? Math.round((activeCourtsCount / totalCourts) * 100) : 0;

  // Bookings filtered by selected timeframe
  const timeframeBookings = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return adminBookings.filter((b) => {
      const bookingDate = parseBookingDate(b.date);
      if (!bookingDate) return timeframe !== 'Today';

      const diffDays = Math.round(
        (bookingDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (timeframe === 'Today') {
        return diffDays === 0;
      }
      if (timeframe === 'This week') {
        return diffDays >= -6 && diffDays <= 6;
      }
      // This month
      return (
        bookingDate.getMonth() === today.getMonth() &&
        bookingDate.getFullYear() === today.getFullYear()
      );
    });
  }, [adminBookings, timeframe]);

  const confirmedTimeframeBookings = useMemo(
    () => timeframeBookings.filter((b) => (b.status || 'confirmed') === 'confirmed'),
    [timeframeBookings]
  );

  const confirmedAllBookings = useMemo(
    () => adminBookings.filter((b) => (b.status || 'confirmed') === 'confirmed'),
    [adminBookings]
  );

  const todayBookingsCount = useMemo(() => {
    const todayLabel = formatCurrentDate(new Date());
    return adminBookings.filter((b) => {
      if (b.status === 'cancelled') return false;
      const d = parseBookingDate(b.date);
      return d ? formatCurrentDate(d) === todayLabel : b.date === 'Today';
    }).length;
  }, [adminBookings]);

  const totalRevenue = useMemo(
    () => confirmedTimeframeBookings.reduce((sum, b) => sum + b.totalPrice, 0),
    [confirmedTimeframeBookings]
  );

  // Real 7-day revenue breakdown computed from confirmed bookings
  const weeklyRevenue = useMemo<WeeklyRevenueItem[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      const dateLabel = formatCurrentDate(d);

      const value = confirmedAllBookings.reduce((sum, b) => {
        const parsed = parseBookingDate(b.date);
        if (parsed && formatCurrentDate(parsed) === dateLabel) {
          return sum + b.totalPrice;
        }
        return sum;
      }, 0);

      return {
        day: DAYS_SHORT[d.getDay()],
        dateLabel,
        value,
        isToday: i === 6,
      };
    });
  }, [confirmedAllBookings]);

  // Real unique players derived from database bookings
  const derivedMembers = useMemo<MemberOnline[]>(() => {
    const map = new Map<string, MemberOnline>();

    adminBookings.forEach((b) => {
      const status = b.status || 'confirmed';
      const primaryPlayer = b.playerNames[0] || 'Guest Player';
      const existing = map.get(primaryPlayer);

      if (!existing) {
        map.set(primaryPlayer, {
          name: primaryPlayer,
          initials: getInitials(primaryPlayer),
          bookingsCount: 1,
          totalSpent: status === 'cancelled' ? 0 : b.totalPrice,
          court: `Court #${b.courtNumber}`,
          lastBookedDate: b.date,
          status,
        });
      } else {
        existing.bookingsCount += 1;
        if (status !== 'cancelled') {
          existing.totalSpent += b.totalPrice;
        }
      }
    });

    return Array.from(map.values());
  }, [adminBookings]);

  const confirmedMembersCount = useMemo(
    () => derivedMembers.filter((m) => m.status === 'confirmed').length,
    [derivedMembers]
  );

  // Handle Refresh
  const handleRefresh = async () => {
    await Promise.all([loadDashboardData(true), refreshBookings()]);
  };

  // Handle Notifications
  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    await markAllAdminNotificationsReadAPI();
    showToast('All notifications marked as read');
  };

  // Handle Sign Out
  const handleSignOut = async () => {
    await signOut();
    showToast('Signed out of admin session');
    router.replace('/admin/login');
  };

  // Export CSV (real bookings only)
  const handleExportCSV = () => {
    const csvRows = [
      ['Booking ID', 'Court Name', 'Player/Details', 'Date & Time', 'Amount', 'Status'],
      ...adminBookings.map((b) => [
        b.bookingId,
        `"${b.courtName.replace(/"/g, '""')}"`,
        `"${b.playerNames.join(', ').replace(/"/g, '""')}"`,
        `"${b.date} ${b.timeSlot}"`,
        `₱${b.totalPrice}`,
        b.status || 'confirmed',
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `PickleSync_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Report CSV downloaded successfully');
  };

  // Filter courts by search and status
  const filteredCourts = useMemo(() => {
    return courtsList.filter((c) => {
      const matchesSearch =
        searchQuery === '' ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.type.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = courtStatusFilter === 'all' || c.status === courtStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [courtsList, searchQuery, courtStatusFilter]);

  // Filter bookings by tab and search (real bookings only)
  const filteredRecentBookings = useMemo<CombinedBookingItem[]>(() => {
    const items: CombinedBookingItem[] = adminBookings.map((b, idx) => {
      const player = b.playerNames[0] || 'Member';
      return {
        id: b.bookingId,
        court: b.courtName,
        player,
        time: `${b.date} · ${b.timeSlot}`,
        amount: b.totalPrice,
        status: b.status || 'confirmed',
        initials: getInitials(player),
        color: AVATAR_COLORS[idx % AVATAR_COLORS.length],
      };
    });

    return items.filter((b) => {
      const matchesSearch =
        searchQuery === '' ||
        b.court.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.player.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.id.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (bookingFilterTab === 'confirmed') return b.status === 'confirmed';
      if (bookingFilterTab === 'pending') return b.status === 'pending';
      if (bookingFilterTab === 'cancelled') return b.status === 'cancelled';
      return true;
    });
  }, [adminBookings, searchQuery, bookingFilterTab]);

  // Handle status update for a court (persisted to Supabase via backend)
  const handleUpdateCourtStatus = async (newStatus: CourtStatus) => {
    if (!selectedCourtForStatus) return;
    const court = selectedCourtForStatus;
    const ok = await updateCourtStatusAPI(court.id, newStatus);
    if (!ok) {
      showToast(`Failed to update ${court.name} status`);
      return;
    }
    setCourtsList((prev) =>
      prev.map((c) => (c.id === court.id ? { ...c, status: newStatus } : c))
    );
    setIsCourtStatusModalOpen(false);
    showToast(`Updated ${court.name} status to ${newStatus.replace('_', ' ')}`);
  };

  // Handle cancelling a booking (persisted to Supabase via backend)
  const handleCancelBooking = async (bookingId: string) => {
    const ok = await cancelBookingAPI(bookingId);
    if (!ok) {
      showToast(`Failed to cancel reservation ${bookingId}`);
      return;
    }
    await Promise.all([loadDashboardData(false), refreshBookings()]);
    showToast(`Reservation ${bookingId} cancelled`);
  };

  // Handle creating a new reservation (persisted to Supabase via backend)
  const handleCreateReservation = async (data: ReservationFormData) => {
    const selectedCourt = courtsList.find((c) => c.id === data.courtId) || courtsList[0];
    if (!selectedCourt) {
      showToast('No court available to book');
      return;
    }

    if (data.timeSlots.length === 0) {
      showToast('Please select at least one time slot');
      return;
    }

    const totalPrice = selectedCourt.pricePerHour * data.timeSlots.length;

    const apiResult = await createBookingAPI({
      courtId: selectedCourt.id,
      courtNumber: selectedCourt.courtNumber,
      courtName: selectedCourt.name,
      venue: selectedCourt.venue,
      date: data.date,
      timeSlots: data.timeSlots,
      durationMinutes: data.durationMinutes,
      playerNames: [data.playerName],
      totalPrice,
    });

    if (!apiResult) {
      showToast('Failed to create reservation. Slot may already be booked or backend is offline.');
      return;
    }

    addBooking({ ...apiResult, addOns: apiResult.addOns || [] });
    setIsNewBookingModalOpen(false);
    await loadDashboardData(false);
    showToast(
      `Reservation ${apiResult.bookingId} confirmed for ${data.playerName} (${data.timeSlots.length} slot${data.timeSlots.length === 1 ? '' : 's'})!`
    );
  };

  // Subheader titles by active section
  const sectionMeta: Record<NavId, { title: string; subtitle: string }> = {
    Dashboard: {
      title: 'Dashboard',
      subtitle: `Real-time on-site court occupancy, booking revenue, and player activity · Updated ${lastRefreshed}`,
    },
    Courts: {
      title: 'Courts Management',
      subtitle: `Manage court availability, operational schedules, and surfaces · Updated ${lastRefreshed}`,
    },
    Bookings: {
      title: 'Bookings & Reservations',
      subtitle: `Active sessions, player registrations, and upcoming club reservations · Updated ${lastRefreshed}`,
    },
    Members: {
      title: 'Booked Players Directory',
      subtitle: `Players and reservation summaries synced from Supabase · Updated ${lastRefreshed}`,
    },
    Revenue: {
      title: 'Revenue & Financial Analytics',
      subtitle: `Court rental earnings and 7-day booking trends · Updated ${lastRefreshed}`,
    },
    Settings: {
      title: 'Club Operations & Settings',
      subtitle: `Facility parameters, operating hours, and admin access controls · Updated ${lastRefreshed}`,
    },
  };

  // Auth Gate: loading state or redirecting unauthenticated user
  if (isAuthLoading || !user) {
    return (
      <div className="min-h-screen bg-[#f8fafd] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#0b57d0]" />
          <p className="text-sm font-medium text-[#444746]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  // Auth Gate: signed in as non-admin player
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#f8fafd] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#dadce0] shadow-lg p-7 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fce8e6] text-[#c5221f]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[#1f1f1f]">Administrator Access Required</h1>
            <p className="text-xs text-[#5f6368] leading-relaxed">
              You are signed in as <strong className="text-[#1f1f1f]">{user.email}</strong>, which does not have admin privileges.
            </p>
          </div>
          <div className="rounded-xl bg-[#f8fafd] border border-[#e0e2ec] p-3 text-left text-[11px] text-[#5f6368] space-y-1">
            <p className="font-semibold text-[#1f1f1f]">How to grant admin access:</p>
            <p>
              Set <code className="font-mono text-[#0b57d0]">role = &apos;admin&apos;</code> for this user in the Supabase{' '}
              <code className="font-mono">profiles</code> table (or add the email to{' '}
              <code className="font-mono">NEXT_PUBLIC_ADMIN_EMAILS</code> in <code className="font-mono">.env.local</code>).
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#dadce0] text-xs font-semibold text-[#444746] hover:bg-[#f1f3f4]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Site</span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0b57d0] text-white text-xs font-semibold hover:bg-[#0842a0] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Switch Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#f8fafd] text-[#1f1f1f] font-sans antialiased overflow-hidden">
      {/* ── Sidebar Navigation ────────────────────────────────────────── */}
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeNav={activeNav}
        onSelectNav={(id) => {
          setActiveNav(id);
          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setSidebarOpen(false);
          }
        }}
        courtStatusFilter={courtStatusFilter}
        onSelectCourtFilter={(filter) => {
          setCourtStatusFilter(filter);
          if (activeNav !== 'Courts' && activeNav !== 'Dashboard') {
            setActiveNav('Courts');
          }
        }}
        totalCourts={totalCourts}
        availableCourts={availableCourts}
        inPlayCourts={inPlayCourts}
        reservedCourts={reservedCourts}
        maintenanceCourts={maintenanceCourts}
        totalBookingsCount={adminBookings.length}
        occupancyPercent={occupancyPercent}
        onOpenNewBookingModal={() => setIsNewBookingModalOpen(true)}
      />

      {/* ── Main Panel ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top App Bar */}
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          notifications={notifications}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onSignOut={handleSignOut}
          adminName={profile?.fullName || 'Club Administrator'}
          adminEmail={profile?.email || user.email || ''}
        />

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Subheader Toolbar */}
          <AdminSubheader
            title={sectionMeta[activeNav].title}
            subtitle={sectionMeta[activeNav].subtitle}
            lastRefreshed={lastRefreshed}
            timeframe={timeframe}
            onChangeTimeframe={setTimeframe}
            onExportCSV={handleExportCSV}
          />

          {/* ── Section: Full Dashboard View ────────────────────────────── */}
          {activeNav === 'Dashboard' && (
            <>
              {/* KPI Metrics */}
              <AdminMetricsSection
                totalRevenue={totalRevenue}
                timeframeLabel={timeframe}
                confirmedBookingsCount={confirmedTimeframeBookings.length}
                totalBookingsCount={adminBookings.length}
                todayBookingsCount={todayBookingsCount}
                occupancyPercent={occupancyPercent}
                availableCourts={availableCourts}
                totalCourts={totalCourts}
                activeCourtsCount={activeCourtsCount}
                activeMembersCount={derivedMembers.length}
                confirmedMembersCount={confirmedMembersCount}
              />

              {/* Analytics & Resource Overview */}
              <AdminAnalyticsSection
                weeklyRevenue={weeklyRevenue}
                totalCourts={totalCourts}
                availableCourts={availableCourts}
                inPlayCourts={inPlayCourts}
                reservedCourts={reservedCourts}
                maintenanceCourts={maintenanceCourts}
                onQuickReserve={() => setIsNewBookingModalOpen(true)}
              />

              {/* Courts Overview */}
              <AdminCourtsSection
                courts={filteredCourts}
                statusFilter={courtStatusFilter}
                onSelectStatusFilter={setCourtStatusFilter}
                onSelectCourtForStatus={(court) => {
                  setSelectedCourtForStatus(court);
                  setIsCourtStatusModalOpen(true);
                }}
                liveBookings={adminBookings}
                onQuickBookCourt={(court) => {
                  setDefaultCourtIdForBooking(court.id);
                  setIsNewBookingModalOpen(true);
                }}
              />

              {/* Recent Bookings & Activity */}
              <AdminBookingsSection
                bookings={filteredRecentBookings}
                filterTab={bookingFilterTab}
                onChangeFilterTab={setBookingFilterTab}
                onCancelBooking={handleCancelBooking}
              />

              {/* Quick Actions */}
              <AdminQuickActionsSection
                onNewBooking={() => setIsNewBookingModalOpen(true)}
                onExportCSV={handleExportCSV}
                onOpenSettings={() => {
                  setActiveNav('Settings');
                  showToast('Opened club settings section');
                }}
              />
            </>
          )}

          {/* ── Section: Courts View ────────────────────────────────────── */}
          {activeNav === 'Courts' && (
            <>
              <AdminCourtsSection
                courts={filteredCourts}
                statusFilter={courtStatusFilter}
                onSelectStatusFilter={setCourtStatusFilter}
                onSelectCourtForStatus={(court) => {
                  setSelectedCourtForStatus(court);
                  setIsCourtStatusModalOpen(true);
                }}
                liveBookings={adminBookings}
                onQuickBookCourt={(court) => {
                  setDefaultCourtIdForBooking(court.id);
                  setIsNewBookingModalOpen(true);
                }}
              />

              <AdminQuickActionsSection
                onNewBooking={() => setIsNewBookingModalOpen(true)}
                onExportCSV={handleExportCSV}
              />
            </>
          )}

          {/* ── Section: Bookings View ──────────────────────────────────── */}
          {activeNav === 'Bookings' && (
            <AdminBookingsSection
              bookings={filteredRecentBookings}
              filterTab={bookingFilterTab}
              onChangeFilterTab={setBookingFilterTab}
              onCancelBooking={handleCancelBooking}
            />
          )}

          {/* ── Section: Members View ───────────────────────────────────── */}
          {activeNav === 'Members' && (
            <AdminMembersSection
              members={derivedMembers}
              searchQuery={searchQuery}
            />
          )}

          {/* ── Section: Revenue View ───────────────────────────────────── */}
          {activeNav === 'Revenue' && (
            <>
              <AdminMetricsSection
                totalRevenue={totalRevenue}
                timeframeLabel={timeframe}
                confirmedBookingsCount={confirmedTimeframeBookings.length}
                totalBookingsCount={adminBookings.length}
                todayBookingsCount={todayBookingsCount}
                occupancyPercent={occupancyPercent}
                availableCourts={availableCourts}
                totalCourts={totalCourts}
                activeCourtsCount={activeCourtsCount}
                activeMembersCount={derivedMembers.length}
                confirmedMembersCount={confirmedMembersCount}
              />

              <AdminAnalyticsSection
                weeklyRevenue={weeklyRevenue}
                totalCourts={totalCourts}
                availableCourts={availableCourts}
                inPlayCourts={inPlayCourts}
                reservedCourts={reservedCourts}
                maintenanceCourts={maintenanceCourts}
                onQuickReserve={() => setIsNewBookingModalOpen(true)}
              />
            </>
          )}

          {/* ── Section: Settings View ──────────────────────────────────── */}
          {activeNav === 'Settings' && (
            <div className="bg-white rounded-2xl border border-[#dadce0] p-6 shadow-[0_1px_2px_rgba(60,64,67,0.06)] space-y-6">
              <div>
                <h2 className="text-base font-semibold text-[#1f1f1f]">Club Facility Configuration</h2>
                <p className="text-xs text-[#5f6368] mt-0.5">
                  General preferences, operating hours, and booking rules
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl border border-[#e0e2ec] bg-[#f8fafd] space-y-2">
                  <h3 className="text-xs font-semibold text-[#1f1f1f]">Operating Hours</h3>
                  <p className="text-xs text-[#5f6368]">Current club schedule: Mon - Sun, 08:00 AM - 09:00 PM</p>
                </div>

                <div className="p-4 rounded-xl border border-[#e0e2ec] bg-[#f8fafd] space-y-2">
                  <h3 className="text-xs font-semibold text-[#1f1f1f]">Booking Policy</h3>
                  <p className="text-xs text-[#5f6368]">Advance booking window: up to 5 days ahead.</p>
                </div>
              </div>

              <AdminQuickActionsSection
                onNewBooking={() => setIsNewBookingModalOpen(true)}
                onExportCSV={handleExportCSV}
              />
            </div>
          )}
        </main>
      </div>

      {/* ── Modals ──────────────────────────────────────────────────────── */}
      <NewReservationModal
        isOpen={isNewBookingModalOpen}
        onClose={() => setIsNewBookingModalOpen(false)}
        courts={courtsList}
        defaultCourtId={defaultCourtIdForBooking}
        existingBookings={adminBookings}
        onSubmit={handleCreateReservation}
      />

      <CourtStatusModal
        isOpen={isCourtStatusModalOpen}
        onClose={() => setIsCourtStatusModalOpen(false)}
        court={selectedCourtForStatus}
        onUpdateStatus={handleUpdateCourtStatus}
      />
    </div>
  );
}
