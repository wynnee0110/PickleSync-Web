from typing import List, Dict, Any
from fastapi import APIRouter, Path, Body, Depends
from app.auth import AuthenticatedUser, require_admin
from app.schemas.admin import AdminMetrics, AdminNotification
from app.schemas.court import CourtBase, CourtStatusUpdate
from app.schemas.booking import BookingResponse
from app.services.booking_service import BookingService

router = APIRouter(
    prefix="/admin",
    tags=["Admin Operations"],
    dependencies=[Depends(require_admin)],
)


@router.get("/me", response_model=AuthenticatedUser)
def get_admin_me(current_admin: AuthenticatedUser = Depends(require_admin)):
    """
    Returns the authenticated administrator's identity verified via Supabase JWT.
    """
    return current_admin


@router.get("/metrics", response_model=AdminMetrics)
def get_admin_metrics():
    """
    Returns live club metrics (revenue, occupancy %, court counts).
    """
    courts = BookingService.get_courts()
    bookings = BookingService.get_all_bookings()

    total_courts = len(courts)
    available_courts = sum(1 for c in courts if c.status == "available")
    in_play_courts = sum(1 for c in courts if c.status == "in_play")
    reserved_courts = sum(1 for c in courts if c.status == "reserved")
    maintenance_courts = sum(1 for c in courts if c.status == "maintenance")

    confirmed_bookings = [b for b in bookings if b.status == "confirmed"]
    total_revenue = sum(b.totalPrice for b in confirmed_bookings)
    occupancy = round(((in_play_courts + reserved_courts) / total_courts) * 100) if total_courts > 0 else 0

    return AdminMetrics(
        totalRevenueToday=total_revenue,
        totalBookingsCount=len(bookings),
        liveBookingsCount=len(confirmed_bookings),
        occupancyPercent=occupancy,
        availableCourts=available_courts,
        totalCourts=total_courts,
        inPlayCourts=in_play_courts,
        reservedCourts=reserved_courts,
        maintenanceCourts=maintenance_courts,
    )


@router.patch("/courts/{court_id}/status", response_model=CourtBase)
def update_court_status(
    court_id: str = Path(..., description="Court ID (e.g. 'court-1')"),
    payload: CourtStatusUpdate = Body(...),
):
    """
    Instantly updates live court status ('available', 'in_play', 'reserved', 'maintenance').
    """
    return BookingService.update_court_status(court_id=court_id, new_status=payload.status)


@router.get("/bookings", response_model=List[BookingResponse])
def get_admin_bookings():
    """
    Returns full booking feed for admin dashboard monitoring.
    """
    return BookingService.get_all_bookings()


@router.get("/notifications", response_model=List[AdminNotification])
def get_admin_notifications():
    """
    Returns admin notifications from the database.
    """
    return BookingService.get_notifications()


@router.post("/notifications/read-all")
def mark_all_notifications_read() -> Dict[str, Any]:
    """
    Marks all admin notifications as read.
    """
    return BookingService.mark_all_notifications_read()

