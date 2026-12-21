'use client';
import React, { useState } from 'react';
import { AppointmentFilters, emptyAppointmentFilters } from './appointment-filters';
import { Button } from '@/components/ui/button';
import { CalendarPlus, RefreshCw } from 'lucide-react';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { useSchedulingRole, canManageScheduling } from '@/components/layout/sprint-access';
import { useDemoResource } from '@/lib/demo/use-resource';
import { getAppointments, filterAppointments } from '../services/mock-service';
import { AppointmentSummaryCards } from './appointment-summary-cards';
import { AppointmentTable } from './appointment-table';

export function AppointmentManagement() {
  const [filters, setFilters] = useState({ ...emptyAppointmentFilters });
  const resource = useDemoResource(getAppointments);
  const canManage = canManageScheduling(useSchedulingRole());
  const filtered = filterAppointments(resource.data ?? [], filters);
  return <div className="space-y-6"><PageHeader title="Appointment management" description="Monitor bookings, appointment changes and doctor availability.">{canManage && <ActionLink href="/appointments/new"><CalendarPlus size={16} />New appointment</ActionLink>}<ActionLink secondary href="/doctor-schedules">Doctor schedules</ActionLink></PageHeader><DemoNotice />
    <ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><AppointmentSummaryCards appointments={resource.data ?? []} /><div className="mt-6"><Panel title="Appointment overview" action={<Button size="sm" variant="secondary" onClick={resource.reload} leftIcon={<RefreshCw size={14} />}>Refresh</Button>}><AppointmentFilters value={filters} onChange={setFilters} /><ResourceState loading={false} error={null} retry={resource.reload} empty={!filtered.length}><AppointmentTable key={JSON.stringify(filters)} appointments={filtered} canManage={canManage} /></ResourceState></Panel></div></ResourceState>
  </div>;
}
