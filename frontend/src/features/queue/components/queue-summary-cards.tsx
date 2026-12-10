import React from 'react';
import { SummaryCards } from '@/components/ui/workspace';
import type { QueueEntry } from '../types';
import { queueSummary } from '../selectors';
export { queueSummary } from '../selectors';
export function QueueSummaryCards({ entries }: { entries: QueueEntry[] }) {
  const s = queueSummary(entries);
  return <SummaryCards items={[{ label: 'Total checked in', value: s.total }, { label: 'Waiting', value: s.waiting }, { label: 'Now serving', value: s.active }, { label: 'Completed', value: s.completed }, { label: 'Skipped', value: s.skipped }, { label: 'Cancelled', value: s.cancelled }]} />;
}
