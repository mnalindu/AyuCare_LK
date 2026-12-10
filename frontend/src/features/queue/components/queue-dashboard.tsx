'use client';
import React, { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState, controlClass } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { demoDoctors, patientName, doctorName } from '@/lib/demo/appointments';
import { useDemoResource } from '@/lib/demo/use-resource';
import { activeStatuses, callNextPatient, filterQueue, getQueue } from '../services/mock-service';
import { QueueStatusDialog } from './queue-status-dialog';
import type { QueueEntry, QueueStatus } from '../types';
import { clinicToday } from '@/lib/demo/dates';
import { QueueFilters, defaultQueueFilters } from './queue-filters';
import { QueueTable } from './queue-table';
import { QueueSummaryCards, queueSummary } from './queue-summary-cards';
export function QueueDashboard() {
  const [pendingAction, setAction] = useState<{ entry: QueueEntry; status: QueueStatus } | null>(null);
  const closeAction = useCallback(() => setAction(null), []);
  const [filters, setFilters] = useState(defaultQueueFilters);
  const load = useCallback(() => getQueue({ date: filters.date }), [filters.date]);
  const resource = useDemoResource(load); const entries = resource.data ?? [];
  const [doctorId, setDoctor] = useState(demoDoctors[0].doctorId); const [busy, setBusy] = useState(false); const lock = useRef(false); const toast = useToast(); const canManage = canManageScheduling(useSchedulingRole());
  const current = entries.find(q => q.doctorId === doctorId && activeStatuses.includes(q.queueStatus));
  async function call() { if (lock.current) return; lock.current = true; setBusy(true); try { const next = await callNextPatient(doctorId); toast.success(`Calling ${next.queueNumber}`, `${doctorName(doctorId)} is ready.`); } catch (err) { toast.error('Unable to call next patient', err instanceof Error ? err.message : 'Please retry.'); } finally { setBusy(false); lock.current = false; } }
  return <div className="space-y-6"><PageHeader title="Queue management" description="Manage patient arrivals and consultation flow for today.">{canManage && <ActionLink href="/queue/check-in">Patient check-in</ActionLink>}<ActionLink secondary href="/queue/waiting-room">Waiting room display</ActionLink></PageHeader><DemoNotice /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><QueueSummaryCards entries={entries} /><div className="mt-6 grid gap-6 xl:grid-cols-[1fr_300px]"><Panel title="Patient queue"><QueueFilters value={filters} onChange={setFilters} /><ResourceState loading={false} error={null} retry={resource.reload} empty={!filterQueue(entries, filters).length}><QueueTable key={JSON.stringify(filters)} entries={filterQueue(entries, filters)} allEntries={entries} onAction={canManage && filters.date === clinicToday() ? (entry, status) => setAction({ entry, status }) : undefined} /></ResourceState></Panel><Panel title="Now serving"><label className="block space-y-2 text-xs font-semibold">Doctor<select className={controlClass} value={doctorId} onChange={event => setDoctor(event.target.value)}>{demoDoctors.filter(d => d.available).map(d => <option key={d.doctorId} value={d.doctorId}>{d.name}</option>)}</select></label><p className="my-6 text-center font-mono text-4xl font-bold text-teal-700">{current?.queueNumber ?? '—'}</p><p className="mb-5 text-center text-xs text-text-muted">{current ? patientName(current.patientId) : 'No patient currently called'}</p>{canManage && <Button className="w-full" onClick={call} isLoading={busy} disabled={filters.date !== clinicToday() || !!current || !entries.some(q => q.doctorId === doctorId && q.queueStatus === 'WAITING')}>Call next patient</Button>}<p className="mt-5 text-xs text-text-muted">Completed today: {queueSummary(entries).progress}%</p></Panel></div></ResourceState>{pendingAction && <QueueStatusDialog entry={pendingAction.entry} status={pendingAction.status} onClose={closeAction} />}</div>;
}
