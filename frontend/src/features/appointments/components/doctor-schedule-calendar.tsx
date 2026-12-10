'use client';
import React from 'react';
import Link from 'next/link';
import { displayDate } from '@/lib/demo/dates';
import type { DoctorSchedule } from '../types';
export function DoctorScheduleCalendar({ schedules, canBook }: { schedules: DoctorSchedule[]; canBook: boolean }) {
  return <div className={`grid gap-5 ${schedules.length > 1 ? 'sm:grid-cols-2 xl:grid-cols-3' : ''}`}>{schedules.map(schedule => <section key={schedule.appointmentDate} className="min-w-0 rounded-lg border border-border-subtle p-4"><h3 className="mb-4 text-sm font-semibold">{displayDate(schedule.appointmentDate)}</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{schedule.slots.map(slot => {
    const style = `flex min-h-12 items-center justify-center rounded-md border px-2 py-2 text-xs font-medium ${slot.status === 'BOOKED' ? 'border-warning/25 bg-warning-bg text-warning' : slot.status === 'AVAILABLE' ? 'border-teal-700/20 bg-teal-50 text-teal-700' : 'border-border-subtle bg-bg-canvas text-text-muted'}`;
    if (slot.status === 'BOOKED') return <Link key={slot.time} className={`${style} hover:underline`} href={`/appointments/${slot.appointmentId}`} aria-label={`${slot.time} booked, view appointment`}>{slot.time} · Booked</Link>;
    if (slot.status === 'AVAILABLE' && canBook) return <Link key={slot.time} className={`${style} hover:border-teal-700`} href={`/appointments/new?${new URLSearchParams({ doctorId: schedule.doctorId, date: schedule.appointmentDate, time: slot.time })}`} aria-label={`Book ${schedule.appointmentDate} at ${slot.time}`}>{slot.time} · Available</Link>;
    return <div key={slot.time} className={style} title={slot.reason}>{slot.time} · {slot.status === 'AVAILABLE' ? 'Available' : 'Unavailable'}</div>;
  })}</div></section>)}</div>;
}
