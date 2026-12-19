import { NextResponse } from 'next/server';
import {
  createBookingInDB,
  CreateBookingInput,
  getAllBookingsFromDB,
} from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const bookings = await getAllBookingsFromDB();
    return NextResponse.json(bookings);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to load bookings' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as CreateBookingInput;

    if (!payload.courtId || !payload.courtNumber || !payload.courtName || !payload.date) {
      return NextResponse.json(
        { detail: 'Missing required booking fields.' },
        { status: 400 }
      );
    }

    const result = await createBookingInDB(payload);
    if (result.errorStatus) {
      return NextResponse.json(
        { detail: result.errorDetail || 'Booking failed.' },
        { status: result.errorStatus }
      );
    }

    return NextResponse.json(result.booking, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Invalid booking payload' },
      { status: 400 }
    );
  }
}
