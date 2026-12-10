"use client";
import { useQueueRefresh } from '../use-queue-refresh';
import { Button } from '@/components/ui/button';
import React, { useCallback, useState } from 'react';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { clinicToday } from '@/lib/demo/dates';
import { useDemoResource } from '@/lib/demo/use-resource';
import { filterQueue, getQueue } from '../services/mock-service';
import type { QueueEntry, QueueStatus } from '../types';
import { QueueSummaryCards } from './queue-summary-cards';
import { QueueStatusDialog } from './queue-status-dialog';
import { QueueFilters, defaultQueueFilters } from './queue-filters';
import { QueueTable } from './queue-table';
import { CallNextPatientCard } from './call-next-patient-card';
export function QueueDashboard() {
  const [filters, setFilters] = useState(defaultQueueFilters);
  const load = useCallback(() => getQueue({ date: filters.date }), [filters.date]);
  const resource = useDemoResource(load); const entries = resource.data ?? [];
  const refresh = useQueueRefresh(resource.reload);
  const canManage = canManageScheduling(useSchedulingRole()); const canManageDay = canManage && filters.date === clinicToday();
  const [pendingAction, setAction] = useState<{ entry: QueueEntry; status: QueueStatus } | null>(null);
  const closeAction = useCallback(() => setAction(null), []);
  const action = (entry: QueueEntry, status: QueueStatus) => setAction({ entry, status });
  return <div className="space-y-6"><PageHeader title="Queue management" description="Manage patient arrivals and consultation flow for today.">{canManage && <ActionLink href="/queue/check-in">Patient check-in</ActionLink>}<ActionLink secondary href="/queue/waiting-room">Waiting room display</ActionLink></PageHeader><DemoNotice />{filters.date !== clinicToday() && <p className="rounded-lg border border-border-subtle bg-white p-3 text-xs text-text-muted">Historical queue view. Status changes and call-next actions are unavailable.</p>}{refresh.offline && <p role="status" className="rounded-lg bg-warning-bg p-3 text-sm text-warning">Offline. Automatic refresh is paused; saved demo data remains in this browser.</p>}{refresh.pollError && <p role="alert" className="text-sm text-danger">{refresh.pollError}</p>}<ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><QueueSummaryCards entries={entries} /><p className="mt-3 text-xs text-text-muted">{resource.updatedAt ? `Last refreshed ${resource.updatedAt.toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo' })}` : 'Loading latest queue...'} &middot; Automatic refresh every 10 seconds</p><div className="mt-6 grid gap-6 xl:grid-cols-[1fr_300px]"><Panel title="Patient queue" action={<Button variant="secondary" size="sm" onClick={resource.reload} isLoading={refresh.refreshing}>Refresh queue</Button>}><QueueFilters value={filters} onChange={setFilters} /><ResourceState loading={false} error={null} retry={resource.reload} empty={!filterQueue(entries, filters).length}><QueueTable key={JSON.stringify(filters)} entries={filterQueue(entries, filters)} allEntries={entries} onAction={canManageDay ? action : undefined} /></ResourceState></Panel><CallNextPatientCard entries={entries} canManage={canManageDay} onAction={action} /></div></ResourceState>{pendingAction && <QueueStatusDialog entry={pendingAction.entry} status={pendingAction.status} onClose={closeAction} />}</div>;
}
