/** Rules that keep the demo queue moving. */
import type { AppointmentStatus, QueueStatus } from '@/types';

import { conflict, mockConfig, now } from './core';
import { DEMO_DOCTOR_ID, getDb, type MockAppointment, type MockDoctor, type MockQueueEntry } from './db';

export function setAppointmentStatus(a: MockAppointment, status: AppointmentStatus): void {
  a.status = status;
  a.history.push({ status, at: mockConfig.now().toISOString() });
}

// ---------- queue rules (private: they keep the demo queue moving) ----------

type QueueAction = 'START' | 'COMPLETE' | 'SKIP';

const PRIORITY_RANK = { URGENT: 0, PREGNANT: 1, SENIOR: 1, NORMAL: 1 } as const;

/** Queue order: current first, then WAITING (urgent first, then by number), then the rest. */
export function orderedQueue(doctorId: string): MockQueueEntry[] {
  const today = now().date;
  const rank = (s: QueueStatus) =>
    s === 'IN_CONSULTATION' ? 0 : s === 'CALLED' ? 1 : s === 'WAITING' ? 2 : s === 'NOT_CHECKED_IN' ? 3 : 4;
  return getDb()
    .queue.filter((q) => q.doctorId === doctorId && getDb().appointments.find((a) => a.id === q.appointmentId)?.date === today)
    .sort((a, b) => {
      const r = rank(a.status) - rank(b.status);
      if (r !== 0) return r;
      if (a.status === 'WAITING') {
        const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (p !== 0) return p;
      }
      return a.number - b.number;
    });
}

function queueActions(q: MockQueueEntry): QueueAction[] {
  if (q.status === 'CALLED') return ['START', 'SKIP'];
  if (q.status === 'IN_CONSULTATION') return ['COMPLETE'];
  return [];
}

function syncAppointmentFromQueue(q: MockQueueEntry): void {
  const appt = getDb().appointments.find((a) => a.id === q.appointmentId);
  if (!appt) return;
  const map: Partial<Record<QueueStatus, AppointmentStatus>> = {
    WAITING: 'CHECKED_IN',
    IN_CONSULTATION: 'IN_CONSULTATION',
    COMPLETED: 'COMPLETED',
    SKIPPED: 'NO_SHOW',
  };
  const next = map[q.status];
  if (next && appt.status !== next) setAppointmentStatus(appt, next);
}

function callNextFor(doctor: MockDoctor): void {
  const entries = orderedQueue(doctor.id);
  if (entries.some((e) => e.status === 'CALLED' || e.status === 'IN_CONSULTATION')) {
    conflict('A patient is already called or in consultation.', 'ALREADY_IN_CONSULTATION');
  }
  const next = entries.find((e) => e.status === 'WAITING');
  if (!next) conflict('No patients are waiting.', 'NONE_WAITING');
  next.status = 'CALLED';
  next.calledAt = mockConfig.now().toISOString();
}

function applyQueueAction(entry: MockQueueEntry, action: QueueAction): void {
  if (!queueActions(entry).includes(action)) {
    conflict('The queue changed on another device.', 'QUEUE_CHANGED');
  }
  const at = mockConfig.now().toISOString();
  if (action === 'START') {
    entry.status = 'IN_CONSULTATION';
    entry.startedAt = at;
  } else if (action === 'COMPLETE') {
    entry.status = 'COMPLETED';
    entry.completedAt = at;
  } else {
    entry.status = 'SKIPPED';
  }
  syncAppointmentFromQueue(entry);
}

/** Demo only: moves the demo doctor's queue forward over time so the patient sees it live. */
export function autoAdvance(): void {
  const db = getDb();
  if (mockConfig.autoAdvanceMs <= 0) return;
  const doctor = db.doctors.find((d) => d.id === DEMO_DOCTOR_ID);
  if (!doctor) return;
  const t = mockConfig.now().getTime();
  let steps = Math.floor((t - db.lastAutoAdvance) / mockConfig.autoAdvanceMs);
  if (steps <= 0) return;
  db.lastAutoAdvance += steps * mockConfig.autoAdvanceMs;
  steps = Math.min(steps, 6);
  for (let i = 0; i < steps; i += 1) {
    const entries = orderedQueue(doctor.id);
    const current = entries.find((e) => e.status === 'CALLED' || e.status === 'IN_CONSULTATION');
    if (current?.status === 'IN_CONSULTATION') applyQueueAction(current, 'COMPLETE');
    else if (current?.status === 'CALLED') applyQueueAction(current, 'START');
    else if (entries.some((e) => e.status === 'WAITING')) callNextFor(doctor);
  }
}
