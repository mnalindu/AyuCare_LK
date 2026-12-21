'use client';
import React from 'react';
import { Button } from '@/components/ui/button';
import type { QueueEntry, QueueStatus } from '../types';
export const actionLabels: Record<QueueStatus, string> = { WAITING: 'Return to queue', CALLED: 'Call patient', IN_CONSULTATION: 'Start consultation', COMPLETED: 'Complete consultation', SKIPPED: 'Skip patient', CANCELLED: 'Cancel queue entry' };
const rowActions: Record<QueueStatus, QueueStatus[]> = { WAITING: ['SKIPPED', 'CANCELLED'], CALLED: ['IN_CONSULTATION', 'SKIPPED', 'CANCELLED'], IN_CONSULTATION: ['COMPLETED'], SKIPPED: ['WAITING', 'CANCELLED'], COMPLETED: [], CANCELLED: [] };
export function QueueStatusActions({ entry, onAction }: { entry: QueueEntry; onAction: (entry: QueueEntry, status: QueueStatus) => void }) {
  return <div className="flex flex-wrap gap-1">{rowActions[entry.queueStatus].map(status => <Button key={status} size="sm" variant="ghost" onClick={() => onAction(entry, status)}>{actionLabels[status]}</Button>)}</div>;
}
