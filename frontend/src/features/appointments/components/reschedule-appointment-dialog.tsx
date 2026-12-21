'use client';
import React, { useCallback, useRef, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { ResourceState } from '@/components/ui/workspace';
import { clinicToday, validDate } from '@/lib/demo/dates';
import { useDemoResource } from '@/lib/demo/use-resource';
import type { Appointment } from '../types';
import { buildDoctorSchedule, rescheduleAppointment } from '../services/mock-service';
import { TimeSlotPicker } from './time-slot-picker';
export function RescheduleAppointmentDialog({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const [date, setDate] = useState(appointment.appointmentDate); const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null); const lock = useRef(false); const toast = useToast();
  const close = useCallback(() => { if (!lock.current) onClose(); }, [onClose]);
  const load = useCallback(async () => validDate(date) ? buildDoctorSchedule(appointment.doctorId, date, appointment.appointmentId).slots : [], [date, appointment.doctorId, appointment.appointmentId]);
  const availability = useDemoResource(load);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (lock.current) return; lock.current = true; setBusy(true); setError(null);
    try { await rescheduleAppointment({ appointmentId: appointment.appointmentId, appointmentDate: date, appointmentTime: time }); toast.success('Appointment rescheduled', 'The previous slot is now available.'); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to reschedule.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <Dialog isOpen onClose={close} title="Reschedule appointment" description={`Current appointment: ${appointment.appointmentDate} at ${appointment.appointmentTime}`} maxWidth="lg"><form onSubmit={submit} className="space-y-5"><Input label="New appointment date" type="date" min={clinicToday()} value={date} onChange={e => { setDate(e.target.value); setTime(''); }} disabled={busy} required /><ResourceState loading={availability.loading} error={availability.error} retry={availability.reload}><TimeSlotPicker slots={availability.data ?? []} value={time} onChange={setTime} disabled={busy} /></ResourceState>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<div className="flex justify-end gap-3"><Button variant="secondary" onClick={close} disabled={busy}>Keep appointment</Button><Button type="submit" isLoading={busy} disabled={!time || !validDate(date) || availability.loading || !!availability.error}>Confirm reschedule</Button></div></form></Dialog>;
}
