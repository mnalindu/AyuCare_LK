import React from 'react';
import { SprintGuard } from '@/components/layout/sprint-guard';
export default function AppointmentsLayout({ children }: { children: React.ReactNode }) { return <SprintGuard>{children}</SprintGuard>; }
