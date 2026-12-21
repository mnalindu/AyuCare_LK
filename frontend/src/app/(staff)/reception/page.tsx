import React from 'react';
import { SprintGuard } from '@/components/layout/sprint-guard';
import { LiveAppointments } from '@/features/integration/appointments';
export default function ReceptionPage() { return <SprintGuard managementOnly><LiveAppointments /></SprintGuard>; }
