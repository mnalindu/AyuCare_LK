'use client';
import React, { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { useDemoResource } from '@/lib/demo/use-resource';
import { patientName, doctorName, demoDoctors } from '@/lib/demo/appointments';
import { checkInPatient, getEligibleAppointments, getEstimatedWaitingTime } from '../services/mock-service';
import { EstimatedWaitTime } from './estimated-wait-time';
import type { QueueEntry } from '../types';
export function PatientCheckInForm({ initialAppointmentId = '' }: { initialAppointmentId?: string }) {
  const [search, setSearch] = useState(''); const [selectedId, setSelected] = useState(initialAppointmentId);
  const [success, setSuccess] = useState<QueueEntry | null>(null); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false); const lock = useRef(false); const toast = useToast();
  const load = useCallback(() => getEligibleAppointments(search), [search]); const resource = useDemoResource(load);
  const loadEstimate = useCallback(async () => success ? getEstimatedWaitingTime(success.queueEntryId) : null, [success]);
  const estimate = useDemoResource(loadEstimate);
  const selected = resource.data?.find(a => a.appointmentId === selectedId);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (lock.current) return;
    if (!selected) { setError('Select a confirmed appointment before checking in.'); return; }
    lock.current = true; setBusy(true); setError(null);
    try { const entry = await checkInPatient({ appointmentId: selected.appointmentId, patientId: selected.patientId }); setSuccess(entry); setSelected(''); toast.success('Patient checked in', `Demo queue number ${entry.queueNumber}`); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to check in. Please retry.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Patient check-in" description="Find a confirmed appointment for today and add the patient to the assigned doctor queue." back="/queue" /><DemoNotice />{success && <Panel title="Check-in complete"><div role="status" className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs text-text-muted">Demo queue number</p><p className="my-2 font-mono text-4xl font-bold text-teal-700">{success.queueNumber}</p><p className="text-sm">{doctorName(success.doctorId)} · {demoDoctors.find(d => d.doctorId === success.doctorId)?.room}</p></div><div className="space-y-3">{estimate.data && <EstimatedWaitTime estimate={estimate.data} />}<ActionLink href="/queue">View queue</ActionLink></div></div></Panel>}<form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_300px]"><Panel title="Eligible appointments"><Input label="Search patient or appointment" type="search" placeholder="Patient, doctor or appointment ID" value={search} onChange={e => { setSearch(e.target.value); setSelected(''); }} disabled={busy} /><div className="mt-5"><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload} empty={!resource.data?.length}><fieldset disabled={busy} className="space-y-3"><legend className="sr-only">Select a confirmed appointment</legend>{resource.data?.map(a => <label key={a.appointmentId} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${selectedId === a.appointmentId ? 'border-teal-700 bg-teal-50' : 'border-border-subtle hover:bg-bg-canvas'}`}><input type="radio" name="appointment" className="mt-1 accent-teal-700" value={a.appointmentId} checked={selectedId === a.appointmentId} onChange={() => setSelected(a.appointmentId)} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{patientName(a.patientId)}</span><span className="mt-1 block text-xs text-text-muted">{doctorName(a.doctorId)} · {a.appointmentTime}</span><span className="mt-2 block break-all font-mono text-[11px] text-text-muted">{a.appointmentId}</span></span><Badge variant="teal" className="text-[10px]">Confirmed</Badge></label>)}</fieldset></ResourceState></div></Panel><Panel title="Check-in confirmation">{selected ? <div className="space-y-4 text-sm"><p className="font-semibold">{patientName(selected.patientId)}</p><p>{doctorName(selected.doctorId)}</p><p className="text-text-muted">{selected.appointmentDate} at {selected.appointmentTime}</p><p className="rounded-lg bg-teal-50 p-3 text-xs text-teal-700">Confirmed appointment verified in demo records.</p></div> : <p className="text-sm leading-6 text-text-muted">Select a patient appointment to review the assigned doctor and confirm arrival.</p>}{error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}<Button className="mt-6 w-full" type="submit" isLoading={busy} disabled={!selected || resource.loading || !!resource.error}>Confirm check-in</Button></Panel></form></div>;
}
