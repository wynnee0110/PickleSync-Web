import { NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { updateCourtStatusInDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set(['available', 'in_play', 'reserved', 'maintenance']);

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ courtId: string }> }
) {
  const auth = await requireAdminRequest(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { courtId } = await params;
    const body = (await request.json()) as { status?: string };
    const status = body?.status || '';

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json(
        { detail: 'Status must be one of: available, in_play, reserved, maintenance.' },
        { status: 400 }
      );
    }

    const updated = await updateCourtStatusInDB(decodeURIComponent(courtId), status);
    if (!updated) {
      return NextResponse.json({ detail: 'Court not found.' }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to update court status' },
      { status: 500 }
    );
  }
}
