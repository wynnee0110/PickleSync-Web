import { getServerSupabaseAdminClient, getServerSupabaseClient } from './supabase';
import {
  ALL_SLOT_TIMES,
  formatDateLabel,
  isBeyondAdvanceLimit,
  isSlotInPast,
  parseDateString,
} from './availability';

export interface ServerCourt {
  id: string;
  courtNumber: number;
  name: string;
  venue: string;
  location: string;
  type: 'indoor' | 'outdoor' | 'covered' | 'championship';
  surface: string;
  pricePerHour: number;
  peakPricePerHour: number;
  rating: number;
  reviewCount: number;
  features: string[];
  status: 'available' | 'in_play' | 'reserved' | 'maintenance';
  imageUrl: string;
  slots: never[];
}

export interface ServerBooking {
  bookingId: string;
  courtId: string;
  courtName: string;
  courtNumber: number;
  venue: string;
  date: string;
  timeSlot: string;
  durationMinutes: number;
  playerNames: string[];
  splitPayment: boolean;
  totalPrice: number;
  status: 'confirmed' | 'pending' | 'cancelled';
  createdAt: string;
  accessPassCode: string;
  addOns: never[];
}

export interface ServerNotification {
  id: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

export interface CreateBookingInput {
  courtId: string;
  courtNumber: number;
  courtName: string;
  venue?: string;
  date: string;
  timeSlots: string[];
  durationMinutes?: number;
  playerNames?: string[];
  totalPrice: number;
  splitPayment?: boolean;
  paymentProvider?: string;
}

function mapCourtRow(item: Record<string, unknown>): ServerCourt {
  return {
    id: String(item.id),
    courtNumber: Number(item.court_number),
    name: String(item.name || `Court #${item.court_number}`),
    venue: String(item.venue || 'PickleSync Arena'),
    location: String(item.location || ''),
    type: (item.type as ServerCourt['type']) || 'indoor',
    surface: String(item.surface || ''),
    pricePerHour: Number(item.price_per_hour ?? 200),
    peakPricePerHour: Number(item.peak_price_per_hour ?? 200),
    rating: Number(item.rating ?? 4.95),
    reviewCount: Number(item.review_count ?? 250),
    features: Array.isArray(item.features) ? (item.features as string[]) : [],
    status: (item.status as ServerCourt['status']) || 'available',
    imageUrl: '',
    slots: [],
  };
}

function mapBookingRow(item: Record<string, unknown>): ServerBooking {
  return {
    bookingId: String(item.id),
    courtId: String(item.court_id),
    courtName: String(item.court_name),
    courtNumber: Number(item.court_number),
    venue: String(item.venue || 'PickleSync Arena'),
    date: String(item.booking_date),
    timeSlot: String(item.time_slot),
    durationMinutes: Number(item.duration_minutes ?? 60),
    playerNames: Array.isArray(item.player_names)
      ? (item.player_names as string[])
      : ['Member'],
    splitPayment: false,
    totalPrice: Number(item.total_price ?? 200),
    status: (item.status as ServerBooking['status']) || 'confirmed',
    createdAt: String(item.created_at || ''),
    accessPassCode: String(item.access_pass_code || ''),
    addOns: [],
  };
}

export async function getCourtsFromDB(): Promise<ServerCourt[]> {
  const client = getServerSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from('courts')
    .select('*')
    .order('court_number', { ascending: true });

  if (error || !data) {
    throw new Error(error?.message || 'Failed to fetch courts');
  }

  return data.map((row) => mapCourtRow(row as Record<string, unknown>));
}

export async function updateCourtStatusInDB(
  courtId: string,
  status: string
): Promise<ServerCourt | null> {
  const adminClient = getServerSupabaseAdminClient();
  if (!adminClient) {
    throw new Error('Supabase admin client is not configured');
  }

  const { data, error } = await adminClient
    .from('courts')
    .update({ status })
    .eq('id', courtId)
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    return null;
  }

  return mapCourtRow(data[0] as Record<string, unknown>);
}

export async function getCourtAvailabilityFromDB(
  courtNumber: number,
  dateStr?: string | null
) {
  const parsedDate = parseDateString(dateStr);
  const isBeyond = isBeyondAdvanceLimit(parsedDate);
  const courtId = `court-${courtNumber}`;
  const formattedDate = formatDateLabel(parsedDate);

  const occupiedSlots: string[] = [];
  const client = getServerSupabaseClient();

  if (client) {
    const { data } = await client
      .from('court_slots')
      .select('time_slot')
      .eq('court_id', courtId)
      .eq('date', formattedDate);

    if (data) {
      for (const row of data) {
        if (row.time_slot && !occupiedSlots.includes(row.time_slot)) {
          occupiedSlots.push(row.time_slot);
        }
      }
    }
  }

  for (const slotTime of ALL_SLOT_TIMES) {
    if (isSlotInPast(parsedDate, slotTime) && !occupiedSlots.includes(slotTime)) {
      occupiedSlots.push(slotTime);
    }
  }

  const availableSlots = ALL_SLOT_TIMES.filter((s) => !occupiedSlots.includes(s));
  const openCount = availableSlots.length;
  const isFullyBooked = openCount === 0 || isBeyond;

  return {
    date: formattedDate,
    courtNumber,
    courtId,
    isFullyBooked,
    isBeyondAdvanceLimit: isBeyond,
    openSlotsCount: isBeyond ? 0 : openCount,
    totalSlotsCount: ALL_SLOT_TIMES.length,
    occupiedSlotTimes: isBeyond ? ALL_SLOT_TIMES : occupiedSlots,
    availableSlotTimes: isBeyond ? [] : availableSlots,
  };
}

export async function createBookingInDB(input: CreateBookingInput): Promise<{
  booking?: ServerBooking;
  errorStatus?: number;
  errorDetail?: string;
}> {
  const parsedDate = parseDateString(input.date);
  const formattedDate = formatDateLabel(parsedDate);

  if (isBeyondAdvanceLimit(parsedDate)) {
    return {
      errorStatus: 400,
      errorDetail:
        'Booking advance is strictly limited to 5 days. Please select an earlier date.',
    };
  }

  if (!Array.isArray(input.timeSlots) || input.timeSlots.length === 0) {
    return {
      errorStatus: 400,
      errorDetail: 'At least one time slot is required.',
    };
  }

  for (const slot of input.timeSlots) {
    if (isSlotInPast(parsedDate, slot)) {
      return {
        errorStatus: 400,
        errorDetail: `Time slot ${slot} on ${formattedDate} has already passed. Please select an upcoming time.`,
      };
    }
  }

  const client = getServerSupabaseClient();
  if (!client) {
    return {
      errorStatus: 503,
      errorDetail: 'Supabase is not configured on the server.',
    };
  }

  const newBookingId = `BK-${Math.floor(100000 + Math.random() * 900000)}`;
  const pinCode = Math.floor(1000 + Math.random() * 9000);
  const accessPass = `SYNC-CRT${input.courtNumber}-${pinCode}`;

  const { data, error } = await client.rpc('book_court_atomic', {
    p_booking_id: newBookingId,
    p_court_id: input.courtId,
    p_court_number: input.courtNumber,
    p_court_name: input.courtName,
    p_venue: input.venue || 'PickleSync Arena',
    p_date: formattedDate,
    p_time_slots: input.timeSlots,
    p_duration_minutes: input.durationMinutes || input.timeSlots.length * 60,
    p_player_names:
      input.playerNames && input.playerNames.length > 0
        ? input.playerNames
        : ['Guest Player'],
    p_total_price: Number(input.totalPrice),
    p_access_pass_code: accessPass,
    p_payment_provider: input.paymentProvider || 'card',
  });

  if (error) {
    const msg = error.message || 'Booking failed';
    if (msg.toLowerCase().includes('already booked') || msg.toLowerCase().includes('unique')) {
      return {
        errorStatus: 409,
        errorDetail: 'One or more selected slots are already booked.',
      };
    }
    return {
      errorStatus: 500,
      errorDetail: msg,
    };
  }

  const record = data as Record<string, unknown>;
  return {
    booking: {
      ...mapBookingRow(record),
      splitPayment: Boolean(input.splitPayment),
    },
  };
}

export async function cancelBookingInDB(bookingId: string) {
  const adminClient = getServerSupabaseAdminClient();
  if (!adminClient) {
    throw new Error('Supabase admin client is not configured');
  }

  const { error: bookingErr } = await adminClient
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId);

  if (bookingErr) {
    throw new Error(bookingErr.message);
  }

  const { error: slotsErr } = await adminClient
    .from('court_slots')
    .delete()
    .eq('booking_id', bookingId);

  if (slotsErr) {
    throw new Error(slotsErr.message);
  }

  return {
    success: true,
    message: `Reservation ${bookingId} cancelled and slots released.`,
  };
}

export async function getAllBookingsFromDB(): Promise<ServerBooking[]> {
  const client = getServerSupabaseClient();
  if (!client) return [];

  const { data, error } = await client
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !data) {
    throw new Error(error?.message || 'Failed to fetch bookings');
  }

  return data.map((row) => mapBookingRow(row as Record<string, unknown>));
}

export async function getNotificationsFromDB(): Promise<ServerNotification[]> {
  const adminClient = getServerSupabaseAdminClient();
  if (!adminClient) return [];

  const { data, error } = await adminClient
    .from('admin_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) {
    throw new Error(error?.message || 'Failed to fetch notifications');
  }

  return data.map((item) => ({
    id: String(item.id),
    title: String(item.title),
    desc: String(item.description),
    time: String(item.time_label || item.created_at || ''),
    unread: Boolean(item.unread),
  }));
}

export async function markAllNotificationsReadInDB(): Promise<{ success: boolean }> {
  const adminClient = getServerSupabaseAdminClient();
  if (!adminClient) return { success: false };

  const { error } = await adminClient
    .from('admin_notifications')
    .update({ unread: false })
    .eq('unread', true);

  if (error) {
    throw new Error(error.message);
  }

  return { success: true };
}
