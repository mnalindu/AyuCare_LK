import React from 'react';
import { Panel } from '@/components/ui/workspace';
import { demoPatients, demoDoctors } from '@/lib/demo/appointments';
import { displayDate } from '@/lib/demo/dates';
import type { Appointment } from '../types';
import { AppointmentStatusBadge } from './appointment-status-badge';
export function AppointmentDetailsCard({ appointment: a }: { appointment: Appointment }) {
  const patient = demoPatients.find(p => p.patientId === a.patientId); const doctor = demoDoctors.find(d => d.doctorId === a.doctorId);
  const timestamp = (value: string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo' }).format(new Date(value));
  const details = [['Patient', `${patient?.name} · ${a.patientId} · Age ${patient?.age}`], ['Doctor', `${doctor?.name} · ${doctor?.specialty} · ${doctor?.room}`], ['Date and time', `${displayDate(a.appointmentDate)} at ${a.appointmentTime} (Asia/Colombo)`], ['Consultation type', a.consultationType], ['Reason', a.reason], ['Created', timestamp(a.createdAt)], ['Last updated', timestamp(a.updatedAt)], ...a.cancellationReason ? [['Cancellation reason', a.cancellationReason]] : []];
  return <Panel title="Appointment details" action={<AppointmentStatusBadge status={a.appointmentStatus} />}><p className="mb-6 break-all rounded-lg bg-bg-canvas p-3 font-mono text-xs">{a.appointmentId}</p><dl className="grid gap-6 sm:grid-cols-2">{details.map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-xs text-text-muted">{label}</dt><dd className="mt-2 break-words text-sm font-medium">{value}</dd></div>)}</dl>{a.queueEntryId && <p className="mt-6 rounded-lg bg-teal-50 p-3 text-sm text-teal-700">Patient is checked in. Appointment changes are locked while a queue entry is linked.</p>}</Panel>;
}
