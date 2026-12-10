import React from 'react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { AppointmentStatus } from '../types';
const variants: Record<AppointmentStatus, BadgeProps['variant']> = { PENDING: 'warning', CONFIRMED: 'teal', COMPLETED: 'success', CANCELLED: 'neutral' };
export function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) { return <Badge variant={variants[status]} className="whitespace-nowrap text-[10px] normal-case">{status.charAt(0) + status.slice(1).toLowerCase()}</Badge>; }
