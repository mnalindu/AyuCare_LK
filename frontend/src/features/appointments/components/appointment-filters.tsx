'use client';
import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { controlClass } from '@/components/ui/workspace';
import { demoDoctors } from '@/lib/demo/appointments';
import { appointmentStatuses } from '@/types/scheduling';
import type { AppointmentFilters as Filters } from '../types';
export const emptyAppointmentFilters: Filters = { search: '', date: '', doctorId: '', status: '' };
export function AppointmentFilters({ value, onChange }: { value: Filters; onChange: (value: Filters) => void }) {
  const set = (key: keyof Filters, next: string) => onChange({ ...value, [key]: next });
  return <div className="mb-5 space-y-3 rounded-lg bg-bg-canvas p-3"><Input label="Search appointments" type="search" value={value.search} onChange={e => set('search', e.target.value)} placeholder="Patient, doctor or appointment ID" /><div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4"><Input label="Appointment date" type="date" value={value.date} onChange={e => set('date', e.target.value)} /><label className="space-y-1.5 text-xs font-semibold">Doctor<select className={controlClass} value={value.doctorId} onChange={e => set('doctorId', e.target.value)}><option value="">All doctors</option>{demoDoctors.map(d => <option key={d.doctorId} value={d.doctorId}>{d.name}</option>)}</select></label><label className="space-y-1.5 text-xs font-semibold">Status<select className={controlClass} value={value.status} onChange={e => set('status', e.target.value)}><option value="">All statuses</option>{appointmentStatuses.map(status => <option key={status}>{status}</option>)}</select></label><Button variant="secondary" onClick={() => onChange({ ...emptyAppointmentFilters })}>Clear filters</Button></div></div>;
}
