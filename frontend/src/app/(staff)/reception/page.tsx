import React from 'react';
import { SprintGuard } from '@/components/layout/sprint-guard';
import { ReceptionDashboard } from '@/features/appointments/components/reception-dashboard';
export default function ReceptionPage() { return <SprintGuard managementOnly><ReceptionDashboard /></SprintGuard>; }
