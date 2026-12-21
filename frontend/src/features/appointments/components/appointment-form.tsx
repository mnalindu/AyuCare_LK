'use client';
import React, { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState, controlClass } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { clinicToday, validDate } from '@/lib/demo/dates';
import { useDemoResource } from '@/lib/demo/use-resource';
import { buildDoctorSchedule, createAppointment, getDoctors, getPatients } from '../services/mock-service';
import { bookingSchema, type BookingValues } from '../validation';
import { PatientSelect, DoctorSelect } from './selectors';
import { TimeSlotPicker } from './time-slot-picker';

const getOptions = async () => { const [patients, doctors] = await Promise.all([getPatients(), getDoctors()]); return { patients, doctors }; };
export function AppointmentForm({ initialDoctor = '', initialDate = '', initialTime = '' }: { initialDoctor?: string; initialDate?: string; initialTime?: string }) {
  const router = useRouter(); const toast = useToast(); const locked = useRef(false);
  const role = useSchedulingRole(); const options = useDemoResource(getOptions);
  const [error, setError] = useState<string | null>(null);
  const { register, watch, setValue, handleSubmit, formState: { errors, isSubmitting } } = useForm<BookingValues>({ resolver: zodResolver(bookingSchema), defaultValues: { patientId: '', doctorId: initialDoctor, appointmentDate: validDate(initialDate) && initialDate >= clinicToday() ? initialDate : clinicToday(), appointmentTime: initialTime, consultationType: 'General consultation', reason: '' } });
  const doctorId = watch('doctorId'); const date = watch('appointmentDate');
  const loadSlots = useCallback(async () => doctorId && validDate(date) ? buildDoctorSchedule(doctorId, date).slots : [], [doctorId, date]);
  const availability = useDemoResource(loadSlots);
  const submit = handleSubmit(async values => {
    if (locked.current) return; locked.current = true; setError(null);
    try { const appointment = await createAppointment(values); toast.success('Appointment booked', 'Pending confirmation. Confirm it in appointment details before check-in.'); router.push(`/appointments/${appointment.appointmentId}`); }
    catch (err) { setError(err instanceof Error ? err.message : 'Booking failed. Please retry.'); }
    finally { locked.current = false; }
  });
  if (!canManageScheduling(role)) return <p role="alert">Your role can view appointments but cannot create bookings.</p>;
  return <div className="space-y-6"><PageHeader title="New appointment" description="Choose a patient, doctor and available appointment time." back="/appointments" /><DemoNotice /><ResourceState loading={options.loading} error={options.error} retry={options.reload}>
    <Panel title="Appointment booking"><form onSubmit={submit} noValidate className="space-y-6"><fieldset disabled={isSubmitting} className="grid min-w-0 gap-6 lg:grid-cols-2"><legend className="sr-only">Booking details</legend><PatientSelect patients={options.data?.patients ?? []} value={watch('patientId')} onChange={value => setValue('patientId', value, { shouldValidate: true })} error={errors.patientId?.message} /><DoctorSelect doctors={options.data?.doctors ?? []} availableOnly value={doctorId} onChange={value => { setValue('doctorId', value, { shouldValidate: true }); setValue('appointmentTime', ''); }} error={errors.doctorId?.message} /><Input label="Appointment date" type="date" min={clinicToday()} {...register('appointmentDate', { onChange: () => setValue('appointmentTime', '') })} error={errors.appointmentDate?.message} required /><label className="space-y-2 text-xs font-semibold">Consultation type<select className={controlClass} {...register('consultationType')}><option>General consultation</option><option>Follow-up</option><option>Routine review</option></select></label></fieldset>
      <ResourceState loading={availability.loading} error={availability.error} retry={availability.reload}><TimeSlotPicker slots={availability.data ?? []} value={watch('appointmentTime')} onChange={value => setValue('appointmentTime', value, { shouldValidate: true })} disabled={isSubmitting} error={errors.appointmentTime?.message} /></ResourceState>
      <Input label="Reason or notes" placeholder="Use fictional visit details only" {...register('reason')} error={errors.reason?.message} disabled={isSubmitting} required maxLength={500} />{error && <p role="alert" className="rounded-lg bg-danger-bg p-3 text-sm text-danger">{error}</p>}<div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5"><ActionLink secondary href="/appointments">Back to appointments</ActionLink><Button type="submit" isLoading={isSubmitting} disabled={availability.loading || !!availability.error}>Confirm booking</Button></div>
    </form></Panel></ResourceState></div>;
}
