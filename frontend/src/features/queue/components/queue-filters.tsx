'use client';
import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { controlClass } from '@/components/ui/workspace';
import { demoDoctors } from '@/lib/demo/appointments';
import { clinicToday } from '@/lib/demo/dates';
import { queueStatuses, type QueueFilters as Filters } from '../types';
export const defaultQueueFilters = (): Filters => ({ search: '', doctorId: '', status: '', date: clinicToday(), sort: 'position' });
export function QueueSearchBar({ value, onChange }: { value: string; onChange: (value: string) => void }) { return <Input type="search" label="Search queue" placeholder="Queue number, patient, doctor or appointment ID" value={value} onChange={event => onChange(event.target.value)} />; }
export function QueueFilters({ value, onChange }: { value: Filters; onChange: (value: Filters) => void }) {
  const set = (key: keyof Filters, next: string) => onChange({ ...value, [key]: next });
  return <div className="mb-5 space-y-3 rounded-lg bg-bg-canvas p-3"><QueueSearchBar value={value.search} onChange={search => set('search', search)} /><div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-5"><Input type="date" label="Queue date" value={value.date} onChange={e => set('date', e.target.value)} /><label className="space-y-1.5 text-xs font-semibold">Doctor<select className={controlClass} value={value.doctorId} onChange={e => set('doctorId', e.target.value)}><option value="">All doctors</option>{demoDoctors.map(d => <option key={d.doctorId} value={d.doctorId}>{d.name}</option>)}</select></label><label className="space-y-1.5 text-xs font-semibold">Queue status<select className={controlClass} value={value.status} onChange={e => set('status', e.target.value)}><option value="">All statuses</option>{queueStatuses.map(status => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label><label className="space-y-1.5 text-xs font-semibold">Sort by<select className={controlClass} value={value.sort} onChange={e => set('sort', e.target.value)}><option value="position">Queue order</option><option value="appointment">Appointment time</option><option value="checkIn">Check-in time</option></select></label><Button variant="secondary" onClick={() => onChange(defaultQueueFilters())}>Clear filters</Button></div></div>;
}
