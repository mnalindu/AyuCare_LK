'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Panel, ResourceState, SummaryCards, controlClass } from '@/components/ui/workspace';
import { useLiveResource } from './use-live-resource';
import { api, clinicToday, doctorLabel, listQueue, type AssignedPatient, type Encounter, type HistoryEntry, type Prescription } from './api';

export function DoctorDashboard() {
  const router = useRouter(); const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const loader = useCallback(() => Promise.all([api<AssignedPatient[]>('doctors/me/patients'), listQueue({ date: clinicToday() })]), []);
  const resource = useLiveResource(loader);
  const [patients, queue] = resource.data ?? [[], []];
  const names = new Map(patients.map(p => [p.id, p.fullName]));
  async function start(appointmentId: string, queueEntryId: string) {
    setBusy(true); setError(null);
    try { const saved = sessionStorage.getItem(`ayucare.encounter.${appointmentId}`); if (saved) { router.push(`/encounters/${saved}`); return; } const encounter = await api<Encounter>(`appointments/${appointmentId}/encounter`, 'POST', { queueEntryId }); sessionStorage.setItem(`ayucare.encounter.${appointmentId}`, encounter.id); router.push(`/encounters/${encounter.id}`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to start consultation'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Doctor dashboard" description="Your assigned patients and today's live consultation queue." /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><SummaryCards items={[{ label: 'Assigned patients', value: patients.length }, { label: 'Waiting', value: queue.filter(q => q.status === 'WAITING').length }, { label: 'In consultation', value: queue.filter(q => q.status === 'IN_CONSULTATION').length }]} /><div className="grid gap-6 xl:grid-cols-2"><Panel title="My queue" action={<Button variant="secondary" size="sm" onClick={resource.reload}>Refresh</Button>}><div className="space-y-3">{queue.map(entry => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-semibold">#{entry.position} · {names.get(entry.patientId) ?? entry.patientId.slice(0, 8)}</p><p className="text-xs text-text-muted">{entry.status.replaceAll('_',' ')} · {entry.prediction?.estimatedWaitMinutes ?? 0} min estimated wait</p></div><div className="flex gap-2">{(entry.status === 'CALLED' || entry.status === 'IN_CONSULTATION') && <Button size="sm" disabled={busy} onClick={() => start(entry.appointmentId, entry.id)}>{entry.status === 'CALLED' ? 'Start consultation' : 'Open consultation'}</Button>}<Link className="text-xs text-teal-700 underline" href={`/patients/${entry.patientId}/history`}>History</Link></div></div>)}{!queue.length && <p className="text-sm text-text-muted">No queue entries today.</p>}</div>{error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}</Panel><Panel title="Assigned patients"><div className="space-y-3">{patients.map(patient => <div key={patient.id} className="flex justify-between gap-3 border-b py-2 text-sm"><span>{patient.fullName} · #{patient.patientNumber}</span><Link className="text-teal-700 underline" href={`/patients/${patient.id}/history`}>Medical history</Link></div>)}{!patients.length && <p className="text-sm text-text-muted">No assigned patients.</p>}</div></Panel></div></ResourceState></div>;
}

export function PatientHistory({ patientId }: { patientId: string }) {
  const loader = useCallback(() => api<HistoryEntry[]>(`patients/${patientId}/medical-history`), [patientId]);
  const resource = useLiveResource(loader); const [summary, setSummary] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try { await api(`patients/${patientId}/medical-history`, 'POST', { summary }); setSummary(''); await resource.reload(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to save history'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Patient medical history" description="Assigned-doctor access only." back="/doctor" /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}><Panel title="Recorded history"><div className="space-y-3">{resource.data?.map(row => <article key={row.id} className="rounded-lg border p-4"><p className="whitespace-pre-wrap text-sm">{row.summary}</p><p className="mt-2 text-xs text-text-muted">{new Date(row.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })}</p></article>)}{!resource.data?.length && <p className="text-sm text-text-muted">No history recorded.</p>}</div></Panel><Panel title="Add history"><form onSubmit={save} className="space-y-4"><label className="block text-xs font-semibold">Summary<textarea required maxLength={5000} className={`${controlClass} h-28 py-2`} value={summary} onChange={event => setSummary(event.target.value)} /></label>{error && <p role="alert" className="text-sm text-danger">{error}</p>}<Button type="submit" isLoading={busy} disabled={!summary.trim()}>Save history</Button></form></Panel></ResourceState></div>;
}

export function Consultation({ id }: { id: string }) {
  const resource = useLiveResource(useCallback(() => api<Encounter>(`encounters/${id}`), [id]));
  const encounter = resource.data;
  const [fields, setFields] = useState({ complaints: '', notes: '', findings: '', diagnosis: '', temperatureC: '' });
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const router = useRouter();
  useEffect(() => { if (encounter) setFields({ complaints: encounter.complaints ?? '', notes: encounter.notes ?? '', findings: encounter.findings ?? '', diagnosis: encounter.diagnosis ?? '', temperatureC: encounter.vitalSigns?.temperatureC?.toString() ?? '' }); }, [encounter]);
  async function act(action: 'save' | 'sign' | 'complete' | 'prescribe') {
    setBusy(true); setError(null);
    try {
      if (action === 'save') await api(`encounters/${id}`, 'PATCH', { complaints: fields.complaints, notes: fields.notes, findings: fields.findings, diagnosis: fields.diagnosis, ...(fields.temperatureC ? { vitalSigns: { temperatureC: Number(fields.temperatureC) } } : {}) });
      if (action === 'sign') await api(`encounters/${id}/sign`, 'POST');
      if (action === 'complete') await api(`encounters/${id}/complete`, 'POST');
      if (action === 'prescribe') { const prescription = await api<Prescription>(`encounters/${id}/prescriptions`, 'POST', {}); router.push(`/prescriptions/${prescription.id}`); return; }
      await resource.reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Consultation action failed'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Doctor consultation" description="Document, sign and complete this clinical encounter." back="/doctor" /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}>{encounter && <><SummaryCards items={[{ label: 'Status', value: encounter.status }, { label: 'Patient', value: encounter.patientId.slice(0, 8) }]} /><Panel title="Clinical record"><div className="mb-4 grid gap-3 sm:grid-cols-2">{(['complaints','notes','findings','diagnosis'] as const).map(key => <label key={key} className="text-xs font-semibold capitalize">{key}<textarea disabled={encounter.status !== 'OPEN'} className={`${controlClass} h-24 py-2`} value={fields[key]} placeholder={encounter[key] ?? ''} onChange={event => setFields({ ...fields, [key]: event.target.value })} /></label>)}<Input label="Temperature °C (optional)" type="number" step="0.1" value={fields.temperatureC} onChange={event => setFields({ ...fields, temperatureC: event.target.value })} disabled={encounter.status !== 'OPEN'} /></div><div className="flex flex-wrap gap-3">{encounter.status === 'OPEN' && <><Button onClick={() => act('save')} disabled={busy}>Save notes</Button><Button variant="secondary" onClick={() => act('prescribe')} disabled={busy}>Create prescription</Button><Button variant="secondary" onClick={() => act('sign')} disabled={busy}>Sign encounter</Button></>}{encounter.status === 'SIGNED' && !encounter.endedAt && <Button onClick={() => act('complete')} disabled={busy}>Complete consultation</Button>}</div>{error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}</Panel><Panel title="Prescriptions"><div className="space-y-2">{encounter.prescriptions?.map(p => <Link key={p.id} href={`/prescriptions/${p.id}`} className="block text-sm text-teal-700 underline">{p.id.slice(0, 8)} · {p.status}</Link>)}{!encounter.prescriptions?.length && <p className="text-sm text-text-muted">No prescriptions yet.</p>}</div></Panel></>}</ResourceState></div>;
}

export function PrescriptionEditor({ id }: { id: string }) {
  const resource = useLiveResource(useCallback(() => api<Prescription>(`prescriptions/${id}`), [id]));
  const prescription = resource.data;
  const [item, setItem] = useState({ medicineName: '', strength: '', dose: '', route: '', frequency: '', durationDays: '', instructions: '' });
  const [notes, setNotes] = useState(''), [editingId, setEditingId] = useState<string | null>(null), [preview, setPreview] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  useEffect(() => { if (prescription) setNotes(prescription.notes ?? ''); }, [prescription]);
  async function act(action: 'add' | 'edit' | 'notes' | 'issue' | 'remove', itemId?: string) {
    setBusy(true); setError(null);
    try {
      if (action === 'add' || action === 'edit') { await api(`prescriptions/${id}/items${action === 'edit' ? `/${editingId}` : ''}`, action === 'edit' ? 'PATCH' : 'POST', { ...item, durationDays: item.durationDays ? Number(item.durationDays) : undefined }); setItem({ medicineName: '', strength: '', dose: '', route: '', frequency: '', durationDays: '', instructions: '' }); setEditingId(null); }
      if (action === 'notes') await api(`prescriptions/${id}`, 'PATCH', { notes });
      if (action === 'remove' && itemId) await api(`prescriptions/${id}/items/${itemId}`, 'DELETE');
      if (action === 'issue') await api(`prescriptions/${id}/issue`, 'POST');
      await resource.reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Prescription action failed'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Electronic prescription" description="Doctor-entered medicines. No automatic recommendations or dispensing." back={prescription ? `/encounters/${prescription.encounterId}` : '/doctor'} /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}>{prescription && <><Panel title={`Prescription · ${prescription.status}`}><p className="mb-4 text-xs text-text-muted">Author: {doctorLabel(prescription.doctorId)} · {prescription.issuedAt ? `Issued ${new Date(prescription.issuedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })}` : 'Draft'}</p><div className="space-y-3">{prescription.items.map(row => <div key={row.id} className="flex justify-between rounded-lg border p-3 text-sm"><span>{row.medicineName} {row.strength} · {row.dose} · {row.route} · {row.frequency} · {row.durationDays ?? '—'} days</span>{prescription.status === 'DRAFT' && <div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => { setEditingId(row.id); setItem({ medicineName: row.medicineName, strength: row.strength ?? '', dose: row.dose, route: row.route ?? '', frequency: row.frequency, durationDays: row.durationDays?.toString() ?? '', instructions: row.instructions ?? '' }); }}>Edit</Button><Button size="sm" variant="ghost" onClick={() => act('remove', row.id)} disabled={busy}>Remove</Button></div>}</div>)}{!prescription.items.length && <p className="text-sm text-text-muted">No medicines entered.</p>}</div><Button className="mt-4" variant="secondary" onClick={async () => { try { await api<Prescription>(`prescriptions/${id}/preview`); setPreview(true); } catch (cause) { setError(cause instanceof Error ? cause.message : 'Preview failed'); } }}>Preview</Button>{preview && <p role="status" className="mt-2 text-xs text-teal-700">Preview loaded from backend. Review every item before issuing.</p>}</Panel>{prescription.status === 'DRAFT' && <><Panel title={editingId ? "Edit medicine" : "Add medicine"}><div className="grid gap-3 sm:grid-cols-2">{(Object.keys(item) as (keyof typeof item)[]).map(key => <Input key={key} label={key} value={item[key]} onChange={event => setItem({ ...item, [key]: event.target.value })} />)}</div><Button className="mt-4" disabled={!item.medicineName.trim() || !item.dose.trim() || !item.frequency.trim() || busy} onClick={() => act(editingId ? 'edit' : 'add')}>{editingId ? 'Save item' : 'Add item'}</Button></Panel><Panel title="Finalize"><Input label="Notes" value={notes} onChange={event => setNotes(event.target.value)} /><div className="mt-4 flex gap-3"><Button variant="secondary" onClick={() => act('notes')} disabled={busy}>Save notes</Button><Button onClick={() => act('issue')} disabled={busy || !prescription.items.length}>Issue prescription</Button></div></Panel></>}{error && <p role="alert" className="text-sm text-danger">{error}</p>}</>}</ResourceState></div>;
}
