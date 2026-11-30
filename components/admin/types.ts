import { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  MapPin,
  CalendarCheck,
  Users,
  BarChart3,
  Settings,
} from 'lucide-react';

export type CourtStatus = 'available' | 'in_play' | 'reserved' | 'maintenance';
export type TimeframeOption = 'Today' | 'This week' | 'This month';
export type BookingFilterTab = 'all' | 'confirmed' | 'pending' | 'cancelled';
export type NavId = 'Dashboard' | 'Courts' | 'Bookings' | 'Members' | 'Revenue' | 'Settings';

export interface CombinedBookingItem {
  id: string;
  court: string;
  player: string;
  time: string;
  amount: number;
  status: 'confirmed' | 'pending' | 'cancelled';
  initials: string;
  color: string;
}

export interface MemberOnline {
  name: string;
  initials: string;
  bookingsCount: number;
  totalSpent: number;
  court: string;
  lastBookedDate: string;
  status: 'confirmed' | 'pending' | 'cancelled';
}

export interface AdminNotification {
  id: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

export interface WeeklyRevenueItem {
  day: string;
  dateLabel: string;
  value: number;
  isToday?: boolean;
}

export interface ReservationFormData {
  courtId: string;
  playerName: string;
  timeSlots: string[];
  date: string;
  durationMinutes: number;
}

export interface NavItemConfig {
  id: NavId;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'Dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'Courts', label: 'Courts', icon: MapPin },
  { id: 'Bookings', label: 'Bookings', icon: CalendarCheck },
  { id: 'Members', label: 'Members', icon: Users },
  { id: 'Revenue', label: 'Revenue & Reports', icon: BarChart3 },
  { id: 'Settings', label: 'Settings', icon: Settings },
];
