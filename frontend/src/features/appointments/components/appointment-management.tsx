'use client';
import React from 'react';
import { CalendarPlus } from 'lucide-react';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { useSchedulingRole, canManageScheduling } from '@/components/layout/sprint-access';
import { useDemoResource } from '@/lib/demo/use-resource';
import { getAppointments } from '../services/mock-service';
import { AppointmentSummaryCards } from './appointment-summary-cards';
import { AppointmentTable } from './appointment-table';

export function AppointmentManagement() {
  const resource = useDemoResource(getAppointments);
  const canManage = canManageScheduling(useSchedulingRole());
  return <div className="space-y-6"><PageHeader title="Appointment management" description="Monitor bookings, appointment changes and doctor availability.">{canManage && <ActionLink href="/appointments/new"><CalendarPlus size={16} />New appointment</ActionLink>}<ActionLink secondary href="/doctor-schedules">Doctor schedules</ActionLink></PageHeader><DemoNotice />
    <ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><AppointmentSummaryCards appointments={resource.data ?? []} /><div className="mt-6"><Panel title="Appointment overview"><ResourceState loading={false} error={null} retry={resource.reload} empty={!resource.data?.length}><AppointmentTable appointments={resource.data ?? []} canManage={canManage} /></ResourceState></Panel></div></ResourceState>
  </div>;
}
