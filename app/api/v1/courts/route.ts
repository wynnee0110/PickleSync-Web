import { NextResponse } from 'next/server';
import { getCourtsFromDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const courts = await getCourtsFromDB();
    return NextResponse.json(courts);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to load courts' },
      { status: 500 }
    );
  }
}
