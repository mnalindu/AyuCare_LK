import { t, type StringKey } from '@/i18n';
import { dayOfWeek, formatTime12 } from '@/lib/datetime';
import type { BranchInfo } from '@/types';

type Hours = BranchInfo['openingHours'];

/** Monday first. */
const WEEK = [1, 2, 3, 4, 5, 6, 0] as const;

function ofDay(hours: Hours, day: number): string | null {
  const parts = hours
    .filter((h) => h.day === day)
    .sort((a, b) => a.open.localeCompare(b.open))
    .map((h) => `${formatTime12(h.open)} - ${formatTime12(h.close)}`);
  return parts.length > 0 ? parts.join(', ') : null;
}

/** Hours of the date `today`. `null` when the hospital gave no hours at all: that does not mean closed. */
export function todayHours(hours: Hours, today: string): string | null {
  if (hours.length === 0) return null;
  const open = ofDay(hours, dayOfWeek(today));
  return open ? t('hospital.openToday', { hours: open }) : t('hospital.closedToday');
}

export function weekHours(hours: Hours): { day: number; label: string; text: string }[] {
  return WEEK.map((day) => ({ day, label: t(`weekday.${day}` as StringKey), text: ofDay(hours, day) ?? t('hospital.closed') }));
}
