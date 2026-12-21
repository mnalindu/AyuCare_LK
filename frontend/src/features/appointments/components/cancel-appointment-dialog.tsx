'use client';
import React, { useCallback, useRef, useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import type { Appointment } from '../types';
import { cancelAppointment } from '../services/mock-service';
export function CancelAppointmentDialog({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const [reason, setReason] = useState(''); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false); const lock = useRef(false); const toast = useToast();
  const close = useCallback(() => { if (!lock.current) onClose(); }, [onClose]);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (lock.current) return; lock.current = true; setBusy(true); setError(null);
    try { await cancelAppointment({ appointmentId: appointment.appointmentId, reason }); toast.success('Appointment cancelled', 'The record is retained and its time slot has been released.'); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to cancel.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <Dialog isOpen onClose={close} title="Cancel appointment" description="This cancellation releases the time slot. The appointment record will be retained."><form onSubmit={submit} className="space-y-5"><p className="break-all text-xs text-text-muted">{appointment.appointmentId} · {appointment.appointmentDate} at {appointment.appointmentTime}</p><Input label="Cancellation reason" value={reason} onChange={e => setReason(e.target.value)} required minLength={3} maxLength={500} disabled={busy} />{error && <p role="alert" className="text-sm text-danger">{error}</p>}<div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={close} disabled={busy}>Keep appointment</Button><Button variant="destructive" type="submit" isLoading={busy} disabled={reason.trim().length < 3}>Cancel appointment</Button></div></form></Dialog>;
}
