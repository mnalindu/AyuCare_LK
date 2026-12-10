'use client';
import { estimateWait, queueSummary } from '../selectors';
import { EstimatedWaitTime } from './estimated-wait-time';
import { QueueProgressIndicator } from './queue-progress-indicator';
import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Panel, controlClass } from '@/components/ui/workspace';
import { demoDoctors, patientName, doctorName } from '@/lib/demo/appointments';
import { activeStatuses, callNextPatient } from '../services/mock-service';
import type { QueueEntry, QueueStatus } from '../types';
import { QueueStatusActions } from './queue-status-actions';
import { QueueStatusBadge } from './queue-status-badge';
export function CallNextPatientCard({ entries, canManage, onAction }: { entries: QueueEntry[]; canManage: boolean; onAction: (entry: QueueEntry, status: QueueStatus) => void }) {
  const [doctorId, setDoctor] = useState(demoDoctors[0].doctorId); const [busy, setBusy] = useState(false); const lock = useRef(false); const toast = useToast();
  const current = entries.find(q => q.doctorId === doctorId && activeStatuses.includes(q.queueStatus));
  const nextWaiting = entries.filter(q => q.doctorId === doctorId && q.queueStatus === 'WAITING').sort((a, b) => a.queueOrderAt.localeCompare(b.queueOrderAt))[0];
  async function call() { if (lock.current) return; lock.current = true; setBusy(true); try { const next = await callNextPatient(doctorId); toast.success(`Calling ${next.queueNumber}`, `${doctorName(doctorId)} is ready.`); } catch (err) { toast.error('Unable to call next patient', err instanceof Error ? err.message : 'Please retry.'); } finally { setBusy(false); lock.current = false; } }
  return <Panel title="Now serving"><label className="block space-y-2 text-xs font-semibold">Serving doctor<select className={controlClass} value={doctorId} onChange={event => setDoctor(event.target.value)} disabled={busy}>{demoDoctors.filter(d => d.available).map(d => <option key={d.doctorId} value={d.doctorId}>{d.name}</option>)}</select></label><div aria-live="polite" className="py-6 text-center"><p className="font-mono text-4xl font-bold text-teal-700">{current?.queueNumber ?? '—'}</p><p className="my-3 text-xs text-text-muted">{current ? patientName(current.patientId) : 'No patient currently called'}</p>{current && <QueueStatusBadge status={current.queueStatus} />}</div>{current && canManage && <div className="mb-4"><QueueStatusActions entry={current} onAction={onAction} /></div>}{canManage && <Button className="w-full" onClick={call} isLoading={busy} disabled={!!current || !entries.some(q => q.doctorId === doctorId && q.queueStatus === 'WAITING')}>Call next patient</Button>}{nextWaiting && <div className="mt-4"><EstimatedWaitTime estimate={estimateWait(nextWaiting, entries)} /></div>}<div className="mt-5"><QueueProgressIndicator value={queueSummary(entries).progress} /></div><p className="mt-4 text-xs leading-6 text-text-muted">One called patient or active consultation per doctor. Skipped patients can return at the end of the queue.</p></Panel>;
}
