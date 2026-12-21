import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryKeys } from '@/api/queryKeys';
import { useBranchId } from '@/session/branch';
import { useSession } from '@/session/session';
import { AppointmentSchema, type Appointment } from '@/types';

import { keepOnlyUpcoming, syncVisitReminders } from './visitReminders';

function appointmentsIn(data: unknown): Appointment[] {
  const list = Array.isArray(data) ? data : [data];
  return list.flatMap((item) => {
    const parsed = AppointmentSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Keeps visit reminders in step with what the server says. Every time an appointment or a list of them
 * arrives (booking, reschedule, cancel, refresh), its reminders are set, moved or removed. A visit
 * that is no longer in the upcoming list loses its reminders.
 */
export function VisitReminderSync() {
  const qc = useQueryClient();
  const branchId = useBranchId();
  const profileId = useSession().user?.id ?? null;

  useEffect(() => {
    if (!profileId) return;
    const prefix = queryKeys.patient.appointments(branchId);
    const isAppointments = (key: readonly unknown[]) => prefix.every((part, i) => key[i] === part);
    const upcomingKey = queryKeys.patient.appointmentList(branchId, 'upcoming');
    const sync = (key: readonly unknown[], data: unknown) => {
      const list = appointmentsIn(data);
      if (upcomingKey.every((part, i) => key[i] === part) && Array.isArray(data)) {
        keepOnlyUpcoming(branchId, profileId, list).catch(() => undefined);
      }
      for (const a of list) syncVisitReminders(branchId, profileId, a).catch(() => undefined);
    };
    for (const q of qc.getQueryCache().findAll({ queryKey: prefix })) sync(q.queryKey, q.state.data);
    return qc.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      if (isAppointments(event.query.queryKey)) sync(event.query.queryKey, event.query.state.data);
    });
  }, [qc, branchId, profileId]);

  return null;
}
