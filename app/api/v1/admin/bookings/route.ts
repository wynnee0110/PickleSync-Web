import { NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { getAllBookingsFromDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const bookings = await getAllBookingsFromDB();
    return NextResponse.json(bookings);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to fetch admin bookings' },
      { status: 500 }
    );
  }
}
