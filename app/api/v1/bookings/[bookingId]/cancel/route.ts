import { NextResponse } from 'next/server';
import { cancelBookingInDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const { bookingId } = await params;
    const result = await cancelBookingInDB(decodeURIComponent(bookingId));
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to cancel booking' },
      { status: 500 }
    );
  }
}
