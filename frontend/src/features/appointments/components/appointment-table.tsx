'use client';
import { AppointmentStatusBadge } from './appointment-status-badge';
import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { patientName, doctorName } from '@/lib/demo/appointments';
import { displayDate } from '@/lib/demo/dates';
import type { Appointment } from '../types';

export function AppointmentTable({ appointments, canManage = false }: { appointments: Appointment[]; canManage?: boolean }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(appointments.length / 8));
  const currentPage = Math.min(page, totalPages);
  const rows = appointments.slice((currentPage - 1) * 8, currentPage * 8);
  return <div className="space-y-4"><div className="overflow-x-auto rounded-lg border border-border-subtle"><table className="w-full min-w-[850px] text-left text-sm"><caption className="sr-only">Synthetic clinic appointments</caption><thead className="bg-teal-50 text-xs text-navy-800"><tr>{['Appointment', 'Patient', 'Doctor', 'Date / time', 'Consultation', 'Status', 'Actions'].map(label => <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-border-subtle">{rows.map(a => <tr key={a.appointmentId} className="hover:bg-bg-canvas/70"><td className="max-w-[150px] px-4 py-4"><span className="block truncate font-mono text-xs" title={a.appointmentId}>{a.appointmentId}</span></td><td className="px-4 py-4 font-medium">{patientName(a.patientId)}</td><td className="px-4 py-4 text-text-muted">{doctorName(a.doctorId)}</td><td className="whitespace-nowrap px-4 py-4"><div>{displayDate(a.appointmentDate)}</div><div className="mt-1 text-xs text-text-muted">{a.appointmentTime}</div></td><td className="px-4 py-4 text-xs text-text-muted">{a.consultationType}</td><td className="px-4 py-4 text-xs"><AppointmentStatusBadge status={a.appointmentStatus} /></td><td className="px-4 py-4"><div className="flex flex-wrap gap-3 text-xs font-semibold"><Link aria-label={`View ${a.appointmentId}`} href={`/appointments/${a.appointmentId}`} className="text-teal-700 hover:underline">View</Link>{canManage && !a.queueEntryId && ['PENDING', 'CONFIRMED'].includes(a.appointmentStatus) && <><Link aria-label={`Reschedule ${a.appointmentId}`} href={`/appointments/${a.appointmentId}?action=reschedule`} className="text-teal-700 hover:underline">Reschedule</Link><Link aria-label={`Cancel ${a.appointmentId}`} href={`/appointments/${a.appointmentId}?action=cancel`} className="text-danger hover:underline">Cancel</Link></>}</div></td></tr>)}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted"><span role="status">{appointments.length} appointment{appointments.length === 1 ? '' : 's'} · Page {currentPage} of {totalPages}</span><div className="flex gap-2"><Button size="sm" variant="secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Next</Button></div></div></div>;
}
