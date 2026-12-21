'use client';
import React from 'react';
import Link from 'next/link';
import { CalendarPlus, CalendarDays, ArrowRight } from 'lucide-react';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { workspaceNavigation } from '@/components/layout/navigation';
import { useDemoResource } from '@/lib/demo/use-resource';
import { clinicToday, clinicTime, displayDate } from '@/lib/demo/dates';
import { patientName, doctorName } from '@/lib/demo/appointments';
import { getAppointments } from '../services/mock-service';
import { AppointmentSummaryCards } from './appointment-summary-cards';

export function ReceptionDashboard() {
  const resource = useDemoResource(getAppointments);
  const today = clinicToday();
  const upcoming = (resource.data ?? []).filter(a => a.appointmentDate >= today && (a.appointmentDate !== today || a.appointmentTime >= clinicTime()) && ['PENDING', 'CONFIRMED'].includes(a.appointmentStatus)).slice(0, 6);
  return <div className="space-y-6"><PageHeader title="Receptionist dashboard" description="Patient arrivals, appointments and the day ahead."><ActionLink href="/appointments/new"><CalendarPlus size={16} />New appointment</ActionLink></PageHeader><DemoNotice />
    <ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><AppointmentSummaryCards appointments={resource.data ?? []} />
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_300px]"><Panel title="Upcoming appointments" action={<Link href="/appointments" className="text-xs font-semibold text-teal-700">View all <ArrowRight className="inline" size={12} /></Link>}>
        <ResourceState loading={false} error={null} retry={resource.reload} empty={!upcoming.length}><div className="divide-y divide-border-subtle">{upcoming.map(a => <Link key={a.appointmentId} href={`/appointments/${a.appointmentId}`} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0 hover:text-teal-700"><div className="flex items-center gap-3"><span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700">{a.appointmentTime}</span><div><p className="text-sm font-semibold">{patientName(a.patientId)}</p><p className="mt-1 text-xs text-text-muted">{doctorName(a.doctorId)} · {displayDate(a.appointmentDate)}</p></div></div><span className="text-xs text-text-muted">{a.appointmentStatus.toLowerCase()}</span></Link>)}</div></ResourceState>
      </Panel><Panel title="Quick actions"><div className="flex flex-col gap-3"><ActionLink href="/appointments/new"><CalendarPlus size={16} />Book appointment</ActionLink><ActionLink secondary href="/doctor-schedules"><CalendarDays size={16} />Doctor schedules</ActionLink>{workspaceNavigation.some(item => item.href === '/queue') && <ActionLink secondary href="/queue">Manage queue <ArrowRight size={16} /></ActionLink>}<ActionLink secondary href="/patients/new">Register patient</ActionLink></div><p className="mt-5 text-xs leading-6 text-text-muted">Today, {displayDate(today)}<br />Clinic time: Asia/Colombo</p></Panel></div>
    </ResourceState>
  </div>;
}
