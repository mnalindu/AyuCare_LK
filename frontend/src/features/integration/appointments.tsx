'use client';
import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Panel, ResourceState, SummaryCards, controlClass } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { useLiveResource } from './use-live-resource';
import { api, clinicDate, clinicTime, clinicToday, doctorLabel, getAppointment, getAvailability, listAppointments, listPatients, listSchedules, slotInterval, type Appointment, type Schedule } from './api';

const statusText = (status: string) => status.replaceAll('_', ' ').toLowerCase();

export function LiveAppointments() {
  const [search, setSearch] = useState(''), [date, setDate] = useState(''), [status, setStatus] = useState('');
  const role = useSchedulingRole();
  const loader = useCallback(() => Promise.all([listAppointments({ search, date, status }), listPatients()]), [search, date, status]);
  const resource = useLiveResource(loader);
  const [appointments, patients] = resource.data ?? [[], []];
  const names = new Map(patients.map(patient => [patient.id, patient.fullName]));
  return <div className="space-y-6"><PageHeader title="Appointment management" description="Live clinic bookings from PostgreSQL.">{canManageScheduling(role) && <Link className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white" href="/appointments/new">New appointment</Link>}<Link className="rounded-lg border px-4 py-2 text-sm" href="/doctor-schedules">Doctor schedules</Link></PageHeader>
    <ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}>
      <SummaryCards items={[{ label: 'Appointments', value: appointments.length }, { label: 'Scheduled', value: appointments.filter(a => a.status === 'SCHEDULED').length }, { label: 'Completed', value: appointments.filter(a => a.status === 'COMPLETED').length }]} />
      <Panel title="Appointment overview" action={<Button size="sm" variant="secondary" onClick={resource.reload}>Refresh</Button>}>
        <div className="mb-5 grid gap-3 sm:grid-cols-3"><Input label="Search patient, reason or ID" value={search} onChange={event => setSearch(event.target.value)} /><Input label="Date" type="date" value={date} onChange={event => setDate(event.target.value)} /><label className="space-y-1 text-xs font-semibold">Status<select className={controlClass} value={status} onChange={event => setStatus(event.target.value)}><option value="">All</option>{['SCHEDULED','CHECKED_IN','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW'].map(value => <option key={value} value={value}>{statusText(value)}</option>)}</select></label></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-teal-50"><tr>{['Patient','Doctor','Date / time','Status','Action'].map(label => <th className="px-3 py-3" key={label}>{label}</th>)}</tr></thead><tbody>{appointments.map(a => <tr className="border-b" key={a.id}><td className="px-3 py-3">{names.get(a.patientId) ?? a.patientId.slice(0, 8)}</td><td className="px-3 py-3">{doctorLabel(a.doctorId)}</td><td className="px-3 py-3">{clinicDate(a.startsAt)} {clinicTime(a.startsAt)}</td><td className="px-3 py-3">{statusText(a.status)}</td><td className="px-3 py-3"><Link className="text-teal-700 underline" href={`/appointments/${a.id}`}>View</Link></td></tr>)}</tbody></table>{!appointments.length && <p className="p-5 text-sm text-text-muted">No appointments found.</p>}</div>
      </Panel>
    </ResourceState></div>;
}

export function LiveAppointmentForm({ initialDoctor = '', initialDate = '', initialTime = '' }: { initialDoctor?: string; initialDate?: string; initialTime?: string }) {
  const router = useRouter();
  const [patientId, setPatient] = useState(''), [doctorId, setDoctor] = useState(initialDoctor), [date, setDate] = useState(initialDate || clinicToday()), [time, setTime] = useState(initialTime), [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const options = useLiveResource(useCallback(() => Promise.all([listPatients(), listSchedules()]), []));
  const [patients, schedules] = options.data ?? [[], []];
  const doctors = [...new Set(schedules.filter(schedule => schedule.isActive).map(schedule => schedule.doctorId))];
  const slots = useLiveResource(useCallback(async () => doctorId ? (await getAvailability(doctorId, date)).slots : [], [doctorId, date]));
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try { const appointment = await api<Appointment>('appointments', 'POST', { patientId, doctorId, ...slotInterval(date, time), reason }); router.push(`/appointments/${appointment.id}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Booking failed'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="New appointment" description="Book a real doctor schedule slot." back="/appointments" /><ResourceState loading={options.loading} error={options.error} retry={options.reload}><Panel title="Booking details"><form onSubmit={submit} className="grid gap-5 sm:grid-cols-2"><label className="space-y-1 text-xs font-semibold">Patient<select required className={controlClass} value={patientId} onChange={event => setPatient(event.target.value)}><option value="">Select patient</option>{patients.filter(p => p.isActive).map(patient => <option key={patient.id} value={patient.id}>{patient.fullName} · #{patient.patientNumber}</option>)}</select></label><label className="space-y-1 text-xs font-semibold">Doctor<select required className={controlClass} value={doctorId} onChange={event => { setDoctor(event.target.value); setTime(''); }}><option value="">Select doctor</option>{doctors.map(id => <option key={id} value={id}>{doctorLabel(id)}</option>)}</select></label><Input label="Appointment date" type="date" min={clinicToday()} value={date} onChange={event => { setDate(event.target.value); setTime(''); }} required /><label className="space-y-1 text-xs font-semibold">Available 30-minute start<select required className={controlClass} value={time} onChange={event => setTime(event.target.value)} disabled={!doctorId || slots.loading}><option value="">{slots.loading ? 'Loading slots...' : 'Select time'}</option>{(slots.data ?? []).map(value => <option key={value} value={clinicTime(value)}>{clinicTime(value)}</option>)}</select></label><div className="sm:col-span-2"><Input label="Reason" maxLength={500} value={reason} onChange={event => setReason(event.target.value)} /></div>{error && <p role="alert" className="text-sm text-danger sm:col-span-2">{error}</p>}<div className="sm:col-span-2 flex justify-end"><Button type="submit" isLoading={busy} disabled={!patientId || !doctorId || !time || busy}>Book appointment</Button></div></form></Panel></ResourceState></div>;
}

export function LiveAppointmentDetail({ id }: { id: string }) {
  const role = useSchedulingRole(); const canManage = canManageScheduling(role);
  const [date, setDate] = useState(''), [time, setTime] = useState(''), [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const resource = useLiveResource(useCallback(() => getAppointment(id), [id]));
  const appointment = resource.data;
  const availability = useLiveResource(useCallback(async () => appointment && date ? (await getAvailability(appointment.doctorId, date)).slots : [], [appointment, date]));
  async function mutate(action: 'cancel' | 'reschedule' | 'check-in') {
    if (!appointment) return;
    setBusy(true); setError(null);
    try {
      const body = action === 'cancel' ? { reason } : action === 'reschedule' ? slotInterval(date, time) : undefined;
      await api(`appointments/${id}/${action}`, 'POST', body);
      await resource.reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to update appointment'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Appointment details" description="Live appointment and permitted actions." back="/appointments" /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}>
    {appointment && <Panel title={`Appointment ${appointment.id.slice(0, 8)}`}><dl className="grid gap-4 sm:grid-cols-2 text-sm">{[['Patient ID', appointment.patientId],['Doctor', doctorLabel(appointment.doctorId)],['Date', clinicDate(appointment.startsAt)],['Time', clinicTime(appointment.startsAt)],['Status', statusText(appointment.status)],['Reason', appointment.reason ?? '—']].map(([label, value]) => <div key={label}><dt className="text-text-muted">{label}</dt><dd className="font-semibold break-all">{value}</dd></div>)}</dl>
      {canManage && appointment.status === 'SCHEDULED' && <div className="mt-6 space-y-4 border-t pt-5"><div className="flex flex-wrap gap-3"><Input label="New date" type="date" min={clinicToday()} value={date} onChange={event => { setDate(event.target.value); setTime(''); }} /><label className="text-xs font-semibold">New time<select className={controlClass} value={time} onChange={event => setTime(event.target.value)}><option value="">Select slot</option>{(availability.data ?? []).map(slot => <option key={slot} value={clinicTime(slot)}>{clinicTime(slot)}</option>)}</select></label><Button onClick={() => mutate('reschedule')} disabled={!date || !time || busy}>Reschedule</Button></div><div className="flex flex-wrap gap-3"><Input label="Cancellation reason" value={reason} onChange={event => setReason(event.target.value)} maxLength={500} /><Button variant="destructive" onClick={() => mutate('cancel')} disabled={busy}>Cancel</Button>{clinicDate(appointment.startsAt) === clinicToday() && <Button variant="secondary" onClick={() => mutate('check-in')} disabled={busy}>Check in patient</Button>}</div></div>}
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}</Panel>}
  </ResourceState></div>;
}

export function LiveDoctorSchedules() {
  const role = useSchedulingRole(); const canCreate = role === 'SUPER_ADMIN' || role === 'CLINIC_ADMIN';
  const [date, setDate] = useState(clinicToday()), [doctorId, setDoctor] = useState(''), [day, setDay] = useState('1'), [start, setStart] = useState('540'), [end, setEnd] = useState('720');
  const [error, setError] = useState<string | null>(null);
  const schedules = useLiveResource(useCallback(listSchedules, []));
  const doctors = [...new Set((schedules.data ?? []).map(row => row.doctorId))];
  const selected = doctorId || doctors[0] || '';
  const availability = useLiveResource(useCallback(async () => selected ? getAvailability(selected, date) : { doctorId: '', date, slots: [] }, [selected, date]));
  async function create(event: React.FormEvent) {
    event.preventDefault(); setError(null);
    try { await api<Schedule>('doctor-schedules', 'POST', { doctorId: selected, dayOfWeek: Number(day), startMinute: Number(start), endMinute: Number(end) }); await schedules.reload(); await availability.reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to create schedule'); }
  }
  return <div className="space-y-6"><PageHeader title="Doctor schedules" description="Live weekly schedules and available appointment slots." back="/appointments" /><ResourceState loading={schedules.loading} error={schedules.error} retry={schedules.reload}><Panel title="Availability"><div className="mb-4 flex flex-wrap gap-4"><label className="text-xs font-semibold">Doctor<select className={controlClass} value={selected} onChange={event => setDoctor(event.target.value)}>{doctors.map(id => <option key={id} value={id}>{doctorLabel(id)}</option>)}</select></label><Input label="Date" type="date" value={date} onChange={event => setDate(event.target.value)} /></div><ResourceState loading={availability.loading} error={availability.error} retry={availability.reload}><div className="flex flex-wrap gap-2">{(availability.data?.slots ?? []).map(slot => <Link key={slot} href={`/appointments/new?doctorId=${selected}&date=${date}&time=${clinicTime(slot)}`} className="rounded-lg border px-3 py-2 text-sm text-teal-700">{clinicTime(slot)}</Link>)}{!availability.data?.slots.length && <p className="text-sm text-text-muted">No available slots.</p>}</div></ResourceState></Panel><Panel title="Weekly schedules"><div className="space-y-2 text-sm">{(schedules.data ?? []).filter(row => !selected || row.doctorId === selected).map(row => <p key={row.id}>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][row.dayOfWeek]} · {String(Math.floor(row.startMinute / 60)).padStart(2,'0')}:{String(row.startMinute % 60).padStart(2,'0')}–{String(Math.floor(row.endMinute / 60)).padStart(2,'0')}:{String(row.endMinute % 60).padStart(2,'0')} · {row.isActive ? 'Active' : 'Inactive'}</p>)}</div></Panel>
    {canCreate && <Panel title="Add doctor hours"><form onSubmit={create} className="flex flex-wrap items-end gap-3"><label className="text-xs">Day<select className={controlClass} value={day} onChange={event => setDay(event.target.value)}>{['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((name, index) => <option value={index} key={name}>{name}</option>)}</select></label><Input label="Start minute" type="number" min={0} max={1439} value={start} onChange={event => setStart(event.target.value)} /><Input label="End minute" type="number" min={1} max={1440} value={end} onChange={event => setEnd(event.target.value)} /><Button type="submit" disabled={!selected}>Add schedule</Button>{error && <p role="alert" className="text-danger">{error}</p>}</form></Panel>}</ResourceState></div>;
}
