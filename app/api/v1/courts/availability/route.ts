import { NextRequest, NextResponse } from 'next/server';
import { getCourtAvailabilityFromDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const courtNumberParam = request.nextUrl.searchParams.get('courtNumber');
  const dateParam = request.nextUrl.searchParams.get('date');

  const courtNumber = Number(courtNumberParam);
  if (!Number.isInteger(courtNumber) || courtNumber < 1 || courtNumber > 2) {
    return NextResponse.json(
      { detail: 'courtNumber query parameter must be 1 or 2.' },
      { status: 400 }
    );
  }

  try {
    const availability = await getCourtAvailabilityFromDB(courtNumber, dateParam);
    return NextResponse.json(availability);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to check availability' },
      { status: 500 }
    );
  }
}
