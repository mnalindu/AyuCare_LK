/**
 * Asia/Colombo date helpers with no extra libraries.
 * Sri Lanka uses a fixed UTC+05:30 offset (no daylight saving), so the conversion is exact.
 * Dates are `YYYY-MM-DD`, times `HH:mm` (24h); display uses 12-hour `09:30 AM`.
 */
export const COLOMBO_TIME_ZONE = 'Asia/Colombo';
const COLOMBO_OFFSET_MINUTES = 5 * 60 + 30;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** A Date whose UTC fields equal the Colombo wall-clock fields. */
function colomboWallClock(instant: Date): Date {
  return new Date(instant.getTime() + COLOMBO_OFFSET_MINUTES * MS_PER_MINUTE);
}

function toIsoDate(utcDate: Date): string {
  return `${utcDate.getUTCFullYear()}-${pad2(utcDate.getUTCMonth() + 1)}-${pad2(utcDate.getUTCDate())}`;
}

/** Parses `YYYY-MM-DD` to a UTC-midnight Date (calendar arithmetic only). */
export function parseIsoDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
}

/** Today's calendar date in Colombo. */
export function todayColombo(now: Date = new Date()): string {
  return toIsoDate(colomboWallClock(now));
}

/** Current Colombo time `HH:mm`. */
export function nowTimeColombo(now: Date = new Date()): string {
  const w = colomboWallClock(now);
  return `${pad2(w.getUTCHours())}:${pad2(w.getUTCMinutes())}`;
}

/** Current Colombo hour 0-23. */
export function colomboHour(now: Date = new Date()): number {
  return colomboWallClock(now).getUTCHours();
}

export function addDays(date: string, days: number): string {
  return toIsoDate(new Date(parseIsoDate(date).getTime() + days * MS_PER_DAY));
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseIsoDate(b).getTime() - parseIsoDate(a).getTime()) / MS_PER_DAY);
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: string): number {
  return parseIsoDate(date).getUTCDay();
}

/** Monday-to-Sunday week that contains `date`. */
export function weekRange(date: string): { from: string; to: string } {
  const dow = dayOfWeek(date);
  const fromMonday = (dow + 6) % 7;
  const from = addDays(date, -fromMonday);
  return { from, to: addDays(from, 6) };
}

/** Inclusive list of dates. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  const n = daysBetween(from, to);
  for (let i = 0; i <= n; i += 1) out.push(addDays(from, i));
  return out;
}

/** `14:30` → `02:30 PM`, `00:05` → `12:05 AM`, `12:00` → `12:00 PM`. */
export function formatTime12(time: string): string {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${pad2(h12)}:${pad2(m)} ${suffix}`;
}

export type DateFormat = 'long' | 'medium' | 'short' | 'weekdayShort' | 'dayNumber' | 'weekdayLong';

/**
 * long: `Thursday, 10 Dec 2026` · medium: `Thu, 10 Dec 2026` · short: `10 Dec`
 * weekdayShort: `Thu` · dayNumber: `10` · weekdayLong: `Thursday`
 */
export function formatDate(date: string, format: DateFormat = 'medium'): string {
  const d = parseIsoDate(date);
  const wdS = WEEKDAYS_SHORT[d.getUTCDay()] ?? '';
  const wdL = WEEKDAYS_LONG[d.getUTCDay()] ?? '';
  const mon = MONTHS_SHORT[d.getUTCMonth()] ?? '';
  const day = d.getUTCDate();
  const year = d.getUTCFullYear();
  switch (format) {
    case 'long':
      return `${wdL}, ${day} ${mon} ${year}`;
    case 'short':
      return `${day} ${mon}`;
    case 'weekdayShort':
      return wdS;
    case 'weekdayLong':
      return wdL;
    case 'dayNumber':
      return String(day);
    case 'medium':
    default:
      return `${wdS}, ${day} ${mon} ${year}`;
  }
}

/** "Today" / "Tomorrow" / medium date. */
export function relativeDayLabel(date: string, today: string = todayColombo()): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return formatDate(date, 'medium');
}

/** ISO timestamp → Colombo `10:42 AM`. */
export function formatTimestampTime(iso: string): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return '';
  return formatTime12(nowTimeColombo(instant));
}

/** ISO timestamp → Colombo `Thu, 10 Dec 2026, 10:42 AM`. */
export function formatTimestamp(iso: string): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return '';
  return `${formatDate(todayColombo(instant), 'medium')}, ${formatTime12(nowTimeColombo(instant))}`;
}

/** Whole minutes elapsed since an ISO timestamp (never negative). */
export function minutesSince(iso: string, now: Date = new Date()): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((now.getTime() - t) / MS_PER_MINUTE));
}

/** Age in whole years on `today`. */
export function ageOn(dateOfBirth: string, today: string = todayColombo()): number {
  const [by, bm, bd] = dateOfBirth.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  if (!by || !bm || !bd || !ty || !tm || !td) return 0;
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return Math.max(0, age);
}

/** Compares date + time pairs chronologically. */
export function compareDateTime(a: { date: string; time: string }, b: { date: string; time: string }): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.time !== b.time) return a.time < b.time ? -1 : 1;
  return 0;
}

/** `HH:mm` + minutes → `HH:mm` (same day, clamped to 23:59). */
export function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = Math.min(23 * 60 + 59, (h ?? 0) * 60 + (m ?? 0) + minutes);
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

/** True if `YYYY-MM-DD` is a real calendar date. */
export function isValidIsoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  return toIsoDate(parseIsoDate(date)) === date;
}
