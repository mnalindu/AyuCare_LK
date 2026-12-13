'use client';
import { QueueStatusBadge } from './queue-status-badge';
import { QueueStatusActions } from './queue-status-actions';
import { estimateWait } from '../selectors';
import { EstimatedWaitTime } from './estimated-wait-time';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { patientName, doctorName } from '@/lib/demo/appointments';
import type { QueueEntry, QueueStatus } from '../types';
export function QueueTable({ entries, allEntries, onAction }: { entries: QueueEntry[]; allEntries: QueueEntry[]; onAction?: (entry: QueueEntry, status: QueueStatus) => void }) {
  const [page, setPage] = useState(1); const pages = Math.max(1, Math.ceil(entries.length / 8)); const current = Math.min(page, pages);
  const time = (value: string) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' }).format(new Date(value));
  return <div className="space-y-4"><div role="region" aria-label="Patient queue table" tabIndex={0} className="overflow-x-auto rounded-lg border border-border-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"><table className="w-full min-w-[1000px] text-left text-sm"><caption className="sr-only">Synthetic patient queue</caption><thead className="bg-teal-50 text-xs text-navy-800"><tr>{['Queue', 'Patient', 'Doctor', 'Appointment', 'Check-in', 'Position', 'Estimated wait', 'Status', 'Actions'].map(label => <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-border-subtle">{entries.slice((current - 1) * 8, current * 8).map(q => {
    const estimate = estimateWait(q, allEntries);
    const position = estimate.position;
    return <tr key={q.queueEntryId} className="hover:bg-bg-canvas/70"><td className="whitespace-nowrap px-4 py-4 font-mono font-bold text-teal-700">{q.queueNumber}</td><td className="px-4 py-4 font-medium">{patientName(q.patientId)}</td><td className="px-4 py-4 text-xs text-text-muted">{doctorName(q.doctorId)}</td><td className="px-4 py-4">{q.appointmentTime}</td><td className="px-4 py-4 text-xs text-text-muted">{time(q.checkedInAt)}</td><td className="px-4 py-4">{position || '—'}</td><td className="px-4 py-4 text-xs text-text-muted">{q.queueStatus === 'WAITING' ? <EstimatedWaitTime estimate={estimate} compact /> : '-'}</td><td className="px-4 py-4 text-xs"><QueueStatusBadge status={q.queueStatus} /></td><td className="px-4 py-4">{onAction && <QueueStatusActions entry={q} onAction={onAction} />}</td></tr>;
  })}</tbody></table></div><div className="flex flex-wrap items-center justify-between gap-3 text-xs text-text-muted"><span role="status">{entries.length} entries · Page {current} of {pages}</span><div className="flex gap-2"><Button size="sm" variant="secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</Button><Button size="sm" variant="secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</Button></div></div></div>;
}
