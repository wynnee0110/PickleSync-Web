import React, { useState, useMemo } from 'react';
import { Plus, X, Check, Clock } from 'lucide-react';
import { Court, BookingReservation } from '@/types/booking';
import {
  getDynamicScheduleDates,
  formatCurrentDate,
  isTimeSlotPassedToday,
} from '@/lib/courtAvailability';
import { ReservationFormData } from '../types';

const ALL_TIME_SLOTS = [
  '08:00 AM',
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
];

function normalizeBookingDate(rawDate: string): string {
  const trimmed = rawDate.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const dt = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return formatCurrentDate(dt);
  }
  return trimmed;
}

interface NewReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  courts: Court[];
  defaultCourtId?: string;
  existingBookings?: BookingReservation[];
  onSubmit: (data: ReservationFormData) => void;
}

export function NewReservationModal({
  isOpen,
  onClose,
  courts,
  defaultCourtId,
  existingBookings = [],
  onSubmit,
}: NewReservationModalProps) {
  const scheduleDates = useMemo(
    () => (isOpen ? getDynamicScheduleDates() : getDynamicScheduleDates()),
    [isOpen]
  );
  const [formCourtId, setFormCourtId] = useState('');
  const [formPlayerName, setFormPlayerName] = useState('');
  const [selectedTimeSlots, setSelectedTimeSlots] = useState<string[]>([]);
  const [formDate, setFormDate] = useState(
    () => scheduleDates[0]?.dateLabel || formatCurrentDate()
  );

  const effectiveCourtId = formCourtId || defaultCourtId || courts[0]?.id || '';
  const selectedCourt = useMemo(
    () => courts.find((c) => c.id === effectiveCourtId) || courts[0],
    [courts, effectiveCourtId]
  );

  const todayLabel = scheduleDates[0]?.dateLabel || formatCurrentDate();
  const isTodaySelected = formDate === todayLabel;

  // Slots already reserved in live bookings for the selected court & date
  const bookedSlotsSet = useMemo(() => {
    const occupied = new Set<string>();
    if (!selectedCourt) return occupied;

    existingBookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      const matchesCourt =
        b.courtId === selectedCourt.id || b.courtNumber === selectedCourt.courtNumber;
      if (!matchesCourt) return;

      const normalized = normalizeBookingDate(b.date);
      const matchesDate =
        normalized === formDate ||
        (normalized === 'Today' && isTodaySelected) ||
        (normalized === 'Tomorrow' && formDate === scheduleDates[1]?.dateLabel);
      if (!matchesDate) return;

      b.timeSlot
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((slot) => occupied.add(slot));
    });

    return occupied;
  }, [existingBookings, selectedCourt, formDate, isTodaySelected, scheduleDates]);

  // Filter out any selected slots that are now unavailable (e.g. after switching court/date)
  const validSelectedSlots = useMemo(
    () =>
      selectedTimeSlots
        .filter(
          (slot) =>
            !bookedSlotsSet.has(slot) && !isTimeSlotPassedToday(slot, isTodaySelected)
        )
        .sort((a, b) => ALL_TIME_SLOTS.indexOf(a) - ALL_TIME_SLOTS.indexOf(b)),
    [selectedTimeSlots, bookedSlotsSet, isTodaySelected]
  );

  if (!isOpen) return null;

  const toggleTimeSlot = (slot: string) => {
    setSelectedTimeSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const totalHours = validSelectedSlots.length;
  const durationMinutes = totalHours * 60;
  const totalPrice = (selectedCourt?.pricePerHour || 0) * totalHours;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPlayerName.trim() || validSelectedSlots.length === 0 || !effectiveCourtId) return;

    onSubmit({
      courtId: effectiveCourtId,
      playerName: formPlayerName.trim(),
      timeSlots: validSelectedSlots,
      date: formDate,
      durationMinutes,
    });

    setFormPlayerName('');
    setSelectedTimeSlots([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202124]/40 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-[#dadce0] shadow-[0_4px_24px_rgba(60,64,67,0.2)] p-6 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#f1f3f4]">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-[#c2e7ff] text-[#001d35] flex items-center justify-center">
              <Plus className="h-4 w-4 stroke-[3]" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1f1f1f]">New Court Reservation</h3>
              <p className="text-[11px] text-[#5f6368]">Select one or more 1-hour time slots</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#5f6368] hover:bg-[#f1f3f4] rounded-full cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pt-4 space-y-4">
          {/* Player Name */}
          <div>
            <label className="block text-xs font-medium text-[#444746] mb-1">Player Name</label>
            <input
              type="text"
              required
              value={formPlayerName}
              onChange={(e) => setFormPlayerName(e.target.value)}
              placeholder="Enter player or host name"
              className="w-full rounded-xl border border-[#dadce0] px-3 py-2 text-sm text-[#1f1f1f] outline-none focus:border-[#0b57d0] focus:ring-1 focus:ring-[#0b57d0]"
            />
          </div>

          {/* Court & Date Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#444746] mb-1">Court</label>
              <select
                value={effectiveCourtId}
                onChange={(e) => setFormCourtId(e.target.value)}
                className="w-full rounded-xl border border-[#dadce0] px-3 py-2 text-sm text-[#1f1f1f] outline-none focus:border-[#0b57d0] focus:ring-1 focus:ring-[#0b57d0] bg-white cursor-pointer"
              >
                {courts.map((c) => (
                  <option key={c.id} value={c.id}>
                    Court #{c.courtNumber} · ₱{c.pricePerHour}/hr
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#444746] mb-1">Date</label>
              <select
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                className="w-full rounded-xl border border-[#dadce0] px-3 py-2 text-sm text-[#1f1f1f] outline-none focus:border-[#0b57d0] focus:ring-1 focus:ring-[#0b57d0] bg-white cursor-pointer"
              >
                {scheduleDates.map((d) => (
                  <option key={d.dateLabel} value={d.dateLabel}>
                    {d.dateLabel} ({d.tag})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multi-Select Time Slots */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#444746] flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#0b57d0]" />
                <span>Time Slots ({validSelectedSlots.length} selected)</span>
              </label>
              {validSelectedSlots.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTimeSlots([])}
                  className="text-[11px] font-medium text-[#0b57d0] hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {ALL_TIME_SLOTS.map((slot) => {
                const isBooked = bookedSlotsSet.has(slot);
                const isPassed = isTimeSlotPassedToday(slot, isTodaySelected);
                const isDisabled = isBooked || isPassed;
                const isSelected = validSelectedSlots.includes(slot);

                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => toggleTimeSlot(slot)}
                    className={`relative flex flex-col items-center justify-center py-2 px-2 rounded-xl text-xs font-medium border transition-all ${
                      isDisabled
                        ? 'border-[#e0e2ec] bg-[#f1f3f4] text-[#9aa0a6] cursor-not-allowed line-through'
                        : isSelected
                          ? 'border-[#0b57d0] bg-[#e8f0fe] text-[#0b57d0] font-semibold ring-1 ring-[#0b57d0] cursor-pointer'
                          : 'border-[#dadce0] bg-white text-[#1f1f1f] hover:bg-[#f8fafd] hover:border-[#0b57d0]/50 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      {slot}
                    </span>
                    {isBooked && (
                      <span className="text-[9px] font-semibold no-underline text-[#c5221f] mt-0.5">
                        Booked
                      </span>
                    )}
                    {!isBooked && isPassed && (
                      <span className="text-[9px] font-medium no-underline text-[#747775] mt-0.5">
                        Passed
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selection Summary */}
          <div className="rounded-xl bg-[#f8fafd] border border-[#e0e2ec] px-3.5 py-2.5 flex items-center justify-between text-xs">
            <div>
              <span className="text-[#5f6368] block">
                {totalHours === 0
                  ? 'Select at least one time slot'
                  : `${totalHours} hr${totalHours === 1 ? '' : 's'} (${durationMinutes} mins)`}
              </span>
              {validSelectedSlots.length > 0 && (
                <span className="text-[11px] font-medium text-[#1f1f1f] block mt-0.5">
                  {validSelectedSlots.join(', ')}
                </span>
              )}
            </div>
            <div className="text-right shrink-0 ml-3">
              <span className="text-[10px] uppercase font-semibold text-[#5f6368] block">
                Total
              </span>
              <span className="text-sm font-bold text-[#0b57d0]">
                ₱{totalPrice.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#f1f3f4]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-medium text-[#444746] hover:bg-[#f1f3f4] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={validSelectedSlots.length === 0 || !formPlayerName.trim() || courts.length === 0}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#0b57d0] text-white hover:bg-[#0842a0] transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirm Reservation{totalHours > 1 ? ` (${totalHours} Slots)` : ''}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
