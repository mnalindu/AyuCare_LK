import { errorMessage, isApiError } from '@/api/errors';
import { t } from '@/i18n';
import { addDays, weekRange } from '@/lib/datetime';
import type { DoctorAppointment, DoctorQueue } from '@/types';

export type DoctorRange = 'today' | 'tomorrow' | 'week';

export function rangeDates(range: DoctorRange, today: string): { from: string; to: string } {
  if (range === 'today') return { from: today, to: today };
  if (range === 'tomorrow') {
    const d = addDays(today, 1);
    return { from: d, to: d };
  }
  // "This week": today to the end of the Monday-Sunday week.
  return { from: today, to: weekRange(today).to };
}

/** Why "Call next" is disabled, or null when it is allowed. Uses the server's flags only. */
export function callNextBlockedMessage(queue: DoctorQueue | undefined): string | null {
  if (!queue) return null;
  if (queue.canCallNext) return null;
  if (queue.callNextBlockedReason === 'IN_CONSULTATION') return t('doctor.queue.inConsultation');
  return t('doctor.queue.noneWaiting');
}

export function queueErrorMessage(error: unknown): string {
  if (isApiError(error) && error.code === 'CONFLICT') return t('doctor.queue.conflict');
  return errorMessage(error);
}

export type TodayStats = { appointments: number; waiting: number; completed: number; avgConsult: number | null };

export function todayStats(appointments: DoctorAppointment[] | undefined, queue: DoctorQueue | undefined): TodayStats {
  const list = appointments ?? [];
  return {
    appointments: list.filter((a) => a.status !== 'CANCELLED').length,
    waiting: queue ? queue.entries.filter((e) => e.status === 'WAITING').length : 0,
    completed: list.filter((a) => a.status === 'COMPLETED').length,
    avgConsult: queue?.avgConsultMinutes ?? null,
  };
}
