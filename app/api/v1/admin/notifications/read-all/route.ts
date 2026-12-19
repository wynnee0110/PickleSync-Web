import { NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { markAllNotificationsReadInDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminRequest(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const result = await markAllNotificationsReadInDB();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to mark notifications read' },
      { status: 500 }
    );
  }
}
