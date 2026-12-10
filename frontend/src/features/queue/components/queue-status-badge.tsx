import React from 'react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { QueueStatus } from '../types';
const variants: Record<QueueStatus, BadgeProps['variant']> = { WAITING: 'warning', CALLED: 'teal', IN_CONSULTATION: 'teal', COMPLETED: 'success', SKIPPED: 'warning', CANCELLED: 'neutral' };
export function QueueStatusBadge({ status }: { status: QueueStatus }) { return <Badge variant={variants[status]} className="whitespace-nowrap text-[10px] normal-case">{status.replaceAll('_', ' ').toLowerCase()}</Badge>; }
