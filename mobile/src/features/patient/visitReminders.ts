import { t } from '@/i18n';
import { formatTime12 } from '@/lib/datetime';
import { cancelGroup, keepOnly, scheduleGroup } from '@/lib/localNotifications';
import type { Appointment } from '@/types';

/** Reminders before a visit, in minutes: one day and two hours. */
export const VISIT_REMINDER_MINUTES = [24 * 60, 120] as const;

/** Sri Lanka has one offset all year (+05:30). */
export function visitStart(a: Pick<Appointment, 'date' | 'time'>): Date {
  return new Date(`${a.date}T${a.time}:00+05:30`);
}

const PREFIX = 'visit:';
const group = (appointmentId: string) => `${PREFIX}${appointmentId}`;

/**
 * Only a visit the hospital has confirmed gets reminders; any other status removes them.
 * A new date or time replaces them. The text says only the time, never the doctor or the reason.
 * Returns how many reminders are waiting.
 */
export async function syncVisitReminders(branchId: string, profileId: string, a: Appointment, now: Date = new Date()): Promise<number> {
  const scope = { branchId, profileId };
  if (a.status !== 'CONFIRMED') {
    await cancelGroup(scope, group(a.id));
    return 0;
  }
  const start = visitStart(a).getTime();
  const time = formatTime12(a.time);
  return scheduleGroup(
    scope,
    group(a.id),
    `${a.status}|${a.date}|${a.time}`,
    [
      {
        at: new Date(start - VISIT_REMINDER_MINUTES[0] * 60_000),
        title: t('reminder.visit.title'),
        body: t('reminder.visit.day', { time }),
      },
      {
        at: new Date(start - VISIT_REMINDER_MINUTES[1] * 60_000),
        title: t('reminder.visit.title'),
        body: t('reminder.visit.soon', { time }),
      },
    ],
    now,
  );
}

/**
 * The upcoming list is the server's full list of visits still to come. A visit missing from it was
 * cancelled or closed by the hospital, so its reminders go, even if the app never saw the new status.
 */
export function keepOnlyUpcoming(branchId: string, profileId: string, upcoming: readonly Appointment[]): Promise<void> {
  const keep = new Set(upcoming.map((a) => group(a.id)));
  return keepOnly({ branchId, profileId }, (g) => !g.startsWith(PREFIX) || keep.has(g));
}
