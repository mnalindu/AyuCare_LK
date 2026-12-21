import React from 'react';
import { SprintGuard } from '@/components/layout/sprint-guard';
export default function QueueLayout({ children }: { children: React.ReactNode }) { return <SprintGuard>{children}</SprintGuard>; }
