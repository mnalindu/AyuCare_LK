import { t } from '@/i18n';
import { colomboHour } from '@/lib/datetime';

export type DayPart = 'morning' | 'afternoon' | 'evening';

/** Part of the day in Asia/Colombo: 05:00-11:59 morning, 12:00-16:59 afternoon, otherwise evening. */
export function dayPart(now: Date = new Date()): DayPart {
  const h = colomboHour(now);
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  return 'evening';
}

/** "Good morning, Nimal" based on the time in Colombo (not the phone's time zone). */
export function greeting(name: string, now: Date = new Date()): string {
  const key = `home.greeting.${dayPart(now)}` as const;
  const trimmed = name.trim();
  return trimmed ? t(key, { name: trimmed }) : t(key, { name: '' }).replace(/,\s*$/, '');
}
