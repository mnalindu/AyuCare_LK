'use client';
import React, { useCallback, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { demoDoctors } from '@/lib/demo/appointments';
import { addDays, clinicToday, validDate } from '@/lib/demo/dates';
import { useDemoResource } from '@/lib/demo/use-resource';
import { getDoctorSchedule } from '../services/mock-service';
import { DoctorSelect } from './selectors';
import { DoctorScheduleCalendar } from './doctor-schedule-calendar';
export function DoctorSchedules() {
  const [doctorId, setDoctor] = useState(demoDoctors[0].doctorId);
  const [date, setDate] = useState(clinicToday()); const [weekly, setWeekly] = useState(false);
  const canBook = canManageScheduling(useSchedulingRole());
  const loader = useCallback(async () => {
    if (!validDate(date)) throw new Error('Choose a valid schedule date.');
    return Promise.all(Array.from({ length: weekly ? 7 : 1 }, (_, day) => getDoctorSchedule(doctorId, addDays(date, day))));
  }, [date, doctorId, weekly]);
  const resource = useDemoResource(loader);
  return <div className="space-y-6"><PageHeader title="Doctor schedules" description="Explore availability and book an open slot. Weekly view starts from the selected date." back="/appointments" /><DemoNotice /><Panel title="Schedule selection"><div className="grid items-start gap-5 sm:grid-cols-2"><DoctorSelect doctors={demoDoctors} value={doctorId} onChange={setDoctor} /><div className="space-y-4"><Input label="Schedule date" type="date" value={date} onChange={event => setDate(event.target.value)} /><div className="flex gap-2"><Button variant={weekly ? 'secondary' : 'primary'} aria-pressed={!weekly} onClick={() => setWeekly(false)}>Daily</Button><Button variant={weekly ? 'primary' : 'secondary'} aria-pressed={weekly} onClick={() => setWeekly(true)}>Weekly</Button></div></div></div></Panel><Panel title="Availability"><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><p className="mb-5 text-xs leading-6 text-text-muted">{resource.data?.[0]?.workingHours}</p><DoctorScheduleCalendar schedules={resource.data ?? []} canBook={canBook} /></ResourceState></Panel></div>;
}
