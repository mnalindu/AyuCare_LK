'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Panel, ResourceState, SummaryCards, controlClass } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { useLiveResource } from './use-live-resource';
import { api, clinicToday, doctorLabel, listAppointments, listPatients, listQueue, listSchedules, type QueueEntry, type QueueStatus, type WaitingRoom } from './api';

const active = new Set<QueueStatus>(['CALLED','IN_CONSULTATION']);
const statusText = (value: string) => value.replaceAll('_', ' ').toLowerCase();

export function LiveQueueDashboard() {
  const role = useSchedulingRole(); const canManage = canManageScheduling(role); const isDoctor = role === 'DOCTOR';
  const [date, setDate] = useState(clinicToday()), [doctorId, setDoctor] = useState(''), [status, setStatus] = useState(''), [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const loader = useCallback(() => Promise.all([listQueue({ date, doctorId, status, search }), listPatients()]), [date, doctorId, status, search]);
  const resource = useLiveResource(loader);
  const [entries, patients] = resource.data ?? [[], []];
  const names = new Map(patients.map(patient => [patient.id, patient.fullName]));
  const doctors = [...new Set(entries.map(row => row.doctorId))];
  async function action(path: string) {
    setBusy(true); setError(null);
    try { await api(path, 'POST'); await resource.reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Queue action failed'); }
    finally { setBusy(false); }
  }
  async function callNext(id: string) {
    setBusy(true); setError(null);
    try { await api('queue/call-next', 'POST', { doctorId: id, date }); await resource.reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to call next patient'); }
    finally { setBusy(false); }
  }
  const actions = (entry: QueueEntry): { label: string; route: string; doctorOnly?: boolean }[] => {
    if (entry.status === 'WAITING') return [{ label: 'Call', route: 'call' }, { label: 'Skip', route: 'skip' }, { label: 'Cancel', route: 'cancel' }];
    if (entry.status === 'CALLED') return [{ label: 'Start', route: 'start', doctorOnly: true }, { label: 'Skip', route: 'skip' }, { label: 'Cancel', route: 'cancel' }];
    if (entry.status === 'IN_CONSULTATION') return [{ label: 'Complete', route: 'complete', doctorOnly: true }];
    if (entry.status === 'SKIPPED') return [{ label: 'Requeue', route: 'requeue' }, { label: 'Cancel', route: 'cancel' }];
    return [];
  };
  return <div className="space-y-6"><PageHeader title="Queue management" description="Live check-ins and backend waiting-time estimates.">{canManage && <Link className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white" href="/queue/check-in">Patient check-in</Link>}<Link className="rounded-lg border px-4 py-2 text-sm" href="/queue/waiting-room">Waiting room</Link></PageHeader>
    <ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><SummaryCards items={[{ label: 'Waiting', value: entries.filter(e => e.status === 'WAITING').length }, { label: 'Active', value: entries.filter(e => active.has(e.status)).length }, { label: 'Completed', value: entries.filter(e => e.status === 'COMPLETED').length }]} />
      <Panel title="Doctor queue" action={<Button variant="secondary" size="sm" onClick={resource.reload}>Refresh</Button>}><div className="mb-5 grid gap-3 sm:grid-cols-4"><Input label="Date" type="date" value={date} onChange={event => setDate(event.target.value)} /><Input label="Search patient or number" value={search} onChange={event => setSearch(event.target.value)} /><label className="text-xs font-semibold">Doctor<select className={controlClass} value={doctorId} onChange={event => setDoctor(event.target.value)}><option value="">All doctors</option>{doctors.map(id => <option key={id} value={id}>{doctorLabel(id)}</option>)}</select></label><label className="text-xs font-semibold">Status<select className={controlClass} value={status} onChange={event => setStatus(event.target.value)}><option value="">All</option>{['WAITING','CALLED','IN_CONSULTATION','COMPLETED','SKIPPED','CANCELLED'].map(value => <option key={value} value={value}>{statusText(value)}</option>)}</select></label></div>
      {date === clinicToday() && doctors.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{doctors.map(id => <Button key={id} size="sm" variant="secondary" disabled={busy} onClick={() => callNext(id)}>Call next · {doctorLabel(id)}</Button>)}</div>}
      {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
      <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-teal-50"><tr>{['Number','Patient','Doctor','Status','Estimated wait','Actions'].map(label => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead><tbody>{entries.map(entry => <tr className="border-b" key={entry.id}><td className="px-3 py-3 font-mono font-bold text-teal-700">{entry.position}</td><td className="px-3 py-3">{names.get(entry.patientId) ?? entry.patientId.slice(0, 8)}</td><td className="px-3 py-3">{doctorLabel(entry.doctorId)}</td><td className="px-3 py-3">{statusText(entry.status)}</td><td className="px-3 py-3">{entry.status === 'WAITING' ? `~${entry.prediction?.estimatedWaitMinutes ?? 0} min (estimate)` : '—'}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-2">{date === clinicToday() && (canManage || isDoctor) && actions(entry).filter(a => !a.doctorOnly || isDoctor).map(a => <Button key={a.route} size="sm" variant="ghost" disabled={busy} onClick={() => action(`queue/${entry.id}/${a.route}`)}>{a.label}</Button>)}{isDoctor && entry.status === 'IN_CONSULTATION' && <Link href="/doctor" className="text-teal-700 underline">Consultation</Link>}</div></td></tr>)}</tbody></table>{!entries.length && <p className="p-5 text-sm text-text-muted">No queue entries found.</p>}</div></Panel>
    </ResourceState></div>;
}

export function LiveCheckIn({ initialAppointmentId = '' }: { initialAppointmentId?: string }) {
  const [selected, setSelected] = useState(initialAppointmentId), [patientId, setPatient] = useState(''), [doctorId, setDoctor] = useState('');
  const [result, setResult] = useState<QueueEntry | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const loader = useCallback(() => Promise.all([listAppointments({ date: clinicToday(), status: 'SCHEDULED' }), listPatients(), listSchedules()]), []);
  const resource = useLiveResource(loader);
  const [appointments, patients, schedules] = resource.data ?? [[], [], []];
  const names = new Map(patients.map(p => [p.id, p.fullName]));
  const doctors = [...new Set(schedules.filter(s => s.isActive).map(s => s.doctorId))];
  async function submit(walkIn = false) {
    setBusy(true); setError(null);
    try { const entry = walkIn ? await api<QueueEntry>('queue/walk-ins', 'POST', { patientId, doctorId }) : await api<QueueEntry>(`appointments/${selected}/check-in`, 'POST'); setResult(entry); await resource.reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Check-in failed'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Patient check-in" description="Check in a scheduled appointment or approved walk-in." back="/queue" /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><Panel title="Scheduled today"><label className="text-xs font-semibold">Appointment<select className={controlClass} value={selected} onChange={event => setSelected(event.target.value)}><option value="">Select an appointment</option>{appointments.map(a => <option key={a.id} value={a.id}>{names.get(a.patientId) ?? a.patientId.slice(0, 8)} · {doctorLabel(a.doctorId)} · {clinicToday()} · {a.id.slice(0, 8)}</option>)}</select></label><div className="mt-4"><Button disabled={!selected || busy} isLoading={busy} onClick={() => submit()}>Check in appointment</Button></div></Panel><Panel title="Approved walk-in"><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold">Patient<select className={controlClass} value={patientId} onChange={event => setPatient(event.target.value)}><option value="">Select patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.fullName}</option>)}</select></label><label className="text-xs font-semibold">Doctor<select className={controlClass} value={doctorId} onChange={event => setDoctor(event.target.value)}><option value="">Select doctor</option>{doctors.map(id => <option key={id} value={id}>{doctorLabel(id)}</option>)}</select></label></div><div className="mt-4"><Button variant="secondary" disabled={!patientId || !doctorId || busy} onClick={() => submit(true)}>Approve walk-in check-in</Button></div></Panel>{result && <Panel title="Check-in complete"><p role="status">Queue number <strong className="font-mono text-teal-700">{result.position}</strong> · {doctorLabel(result.doctorId)}</p><p className="mt-2 text-sm text-text-muted">Estimated wait: ~{result.prediction?.estimatedWaitMinutes ?? 0} minutes. This is an estimate.</p><Link href="/queue" className="mt-3 inline-block text-teal-700 underline">View queue</Link></Panel>}{error && <p role="alert" className="text-sm text-danger">{error}</p>}</ResourceState></div>;
}

export function LiveWaitingRoom() {
  const [doctorId, setDoctor] = useState(''), [date, setDate] = useState(clinicToday());
  const schedules = useLiveResource(useCallback(listSchedules, []));
  const doctors = [...new Set((schedules.data ?? []).map(row => row.doctorId))]; const selected = doctorId || doctors[0] || '';
  const loader = useCallback(async () => selected ? api<WaitingRoom>(`waiting-room?${new URLSearchParams({ doctorId: selected, date })}`) : { date, entries: [], notice: 'Waiting times are estimates, not guaranteed.' }, [selected, date]);
  const room = useLiveResource(loader);
  const reload = room.reload;
  useEffect(() => { const timer = setInterval(() => { void reload(); }, 10_000); return () => clearInterval(timer); }, [reload]);
  return <div className="waiting-room-screen min-h-screen space-y-6 bg-bg-canvas"><PageHeader title="Waiting room" description="Privacy-safe queue numbers and estimated waits." back="/queue" /><Panel title="Display selection"><div className="flex flex-wrap gap-3"><label className="text-xs font-semibold">Doctor<select className={controlClass} value={selected} onChange={event => setDoctor(event.target.value)}>{doctors.map(id => <option key={id} value={id}>{doctorLabel(id)}</option>)}</select></label><Input label="Date" type="date" value={date} onChange={event => setDate(event.target.value)} /></div></Panel><ResourceState loading={room.loading} error={room.error} retry={room.reload}><div className="grid gap-5 md:grid-cols-2"><Panel title="Now serving"><div className="space-y-4">{room.data?.entries.filter(e => active.has(e.status)).map(entry => <p key={entry.queueNumber} className="font-mono text-5xl font-bold text-teal-700">{entry.queueNumber} <span className="block text-sm font-normal">{statusText(entry.status)}</span></p>)}{!room.data?.entries.some(e => active.has(e.status)) && <p>No patient currently called.</p>}</div></Panel><Panel title="Coming up"><div className="grid grid-cols-2 gap-3">{room.data?.entries.filter(e => e.status === 'WAITING').map(entry => <div key={entry.queueNumber} className="rounded-lg bg-bg-canvas p-4 text-center"><p className="font-mono text-2xl font-bold">{entry.queueNumber}</p><p className="text-xs">~{entry.estimatedWaitMinutes} min</p></div>)}</div></Panel></div><p className="text-xs text-text-muted">{room.data?.notice}</p></ResourceState></div>;
}
