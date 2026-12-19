export const MAX_ADVANCE_DAYS = Number(process.env.MAX_ADVANCE_DAYS || 5);

export const MORNING_SLOTS = [
  '08:00 AM',
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
];

export const AFTERNOON_SLOTS = [
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
  '07:00 PM',
  '08:00 PM',
];

export const ALL_SLOT_TIMES = [...MORNING_SLOTS, ...AFTERNOON_SLOTS];

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// Use Asia/Manila (UTC+8) when running on UTC serverless hosts so "today" & past slots match local arena time
const ARENA_TIMEZONE = process.env.ARENA_TIMEZONE || 'Asia/Manila';

function getArenaNowParts(): {
  year: number;
  monthIndex: number;
  day: number;
  hour: number;
  minute: number;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ARENA_TIMEZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(now);

  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = Number(p.value);
    }
  }

  return {
    year: map.year,
    monthIndex: (map.month || 1) - 1,
    day: map.day || 1,
    hour: map.hour === 24 ? 0 : map.hour || 0,
    minute: map.minute || 0,
  };
}

export function getArenaTodayDate(): Date {
  const { year, monthIndex, day } = getArenaNowParts();
  return new Date(Date.UTC(year, monthIndex, day));
}

export function formatDateLabel(d: Date): string {
  return `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

export function parseDateString(dateStr?: string | null): Date {
  const today = getArenaTodayDate();
  if (!dateStr) return today;

  const clean = dateStr.trim();
  if (clean.toLowerCase() === 'today') return today;
  if (clean.toLowerCase() === 'tomorrow') {
    return new Date(today.getTime() + 86400000);
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (isoMatch) {
    return new Date(
      Date.UTC(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
    );
  }

  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    return new Date(
      Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
    );
  }

  return today;
}

export function isBeyondAdvanceLimit(targetDate: Date): boolean {
  const today = getArenaTodayDate();
  const deltaDays = Math.round((targetDate.getTime() - today.getTime()) / 86400000);
  return deltaDays > MAX_ADVANCE_DAYS || deltaDays < 0;
}

export function isSlotInPast(targetDate: Date, timeSlot: string): boolean {
  const nowParts = getArenaNowParts();
  const today = new Date(Date.UTC(nowParts.year, nowParts.monthIndex, nowParts.day));

  if (targetDate.getTime() < today.getTime()) return true;
  if (targetDate.getTime() > today.getTime()) return false;

  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeSlot.trim());
  if (!match) return false;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const period = match[3].toUpperCase();

  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  return hour < nowParts.hour || (hour === nowParts.hour && minute <= nowParts.minute);
}
