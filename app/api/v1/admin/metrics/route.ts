import { NextResponse } from 'next/server';
import { requireAdminRequest } from '@/lib/server/auth';
import { getAllBookingsFromDB, getCourtsFromDB } from '@/lib/server/bookings';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminRequest(request);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const [courts, bookings] = await Promise.all([
      getCourtsFromDB(),
      getAllBookingsFromDB(),
    ]);

    const totalCourts = courts.length;
    const availableCourts = courts.filter((c) => c.status === 'available').length;
    const inPlayCourts = courts.filter((c) => c.status === 'in_play').length;
    const reservedCourts = courts.filter((c) => c.status === 'reserved').length;
    const maintenanceCourts = courts.filter((c) => c.status === 'maintenance').length;

    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
    const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
    const occupancy =
      totalCourts > 0
        ? Math.round(((inPlayCourts + reservedCourts) / totalCourts) * 100)
        : 0;

    return NextResponse.json({
      totalRevenueToday: totalRevenue,
      totalBookingsCount: bookings.length,
      liveBookingsCount: confirmedBookings.length,
      occupancyPercent: occupancy,
      availableCourts,
      totalCourts,
      inPlayCourts,
      reservedCourts,
      maintenanceCourts,
    });
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : 'Failed to compute metrics' },
      { status: 500 }
    );
  }
}
