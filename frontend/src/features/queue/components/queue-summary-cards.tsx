import React from 'react';
import { SummaryCards } from '@/components/ui/workspace';
import type { QueueEntry, QueueSummary } from '../types';
export function queueSummary(entries: QueueEntry[]): QueueSummary {
  const count = (status: string) => entries.filter(q => q.queueStatus === status).length;
  const completed = count('COMPLETED'); const cancelled = count('CANCELLED');
  return { total: entries.length, waiting: count('WAITING'), active: count('CALLED') + count('IN_CONSULTATION'), completed, skipped: count('SKIPPED'), cancelled, progress: entries.length > cancelled ? Math.round(completed / (entries.length - cancelled) * 100) : 0 };
}
export function QueueSummaryCards({ entries }: { entries: QueueEntry[] }) {
  const s = queueSummary(entries);
  return <SummaryCards items={[{ label: 'Total checked in', value: s.total }, { label: 'Waiting', value: s.waiting }, { label: 'Now serving', value: s.active }, { label: 'Completed', value: s.completed }, { label: 'Skipped', value: s.skipped }, { label: 'Cancelled', value: s.cancelled }]} />;
}
