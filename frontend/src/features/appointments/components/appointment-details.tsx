'use client';
import { CancelAppointmentDialog } from './cancel-appointment-dialog';
import { RescheduleAppointmentDialog } from './reschedule-appointment-dialog';
import React, { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { ActionLink, DemoNotice, PageHeader, Panel, ResourceState } from '@/components/ui/workspace';
import { canManageScheduling, useSchedulingRole } from '@/components/layout/sprint-access';
import { useDemoResource } from '@/lib/demo/use-resource';
import { clinicToday } from '@/lib/demo/dates';
import { getAppointmentById, confirmAppointment } from '../services/mock-service';
import { AppointmentDetailsCard } from './appointment-details-card';
export function AppointmentDetails({ appointmentId, initialAction = null }: { appointmentId: string; initialAction?: string | null }) {
  const load = useCallback(() => getAppointmentById(appointmentId), [appointmentId]); const resource = useDemoResource(load);
  const [action, setAction] = useState<string | null>(initialAction);
  const closeDialog = useCallback(() => setAction(null), []);
  const toast = useToast(); const canManage = canManageScheduling(useSchedulingRole());
  const [busy, setBusy] = useState(false); const locked = useRef(false); const a = resource.data;
  async function confirm() { if (locked.current) return; locked.current = true; setBusy(true); try { await confirmAppointment(appointmentId); toast.success('Appointment confirmed', 'The patient can check in on the appointment date.'); } catch (error) { toast.error('Unable to confirm', error instanceof Error ? error.message : 'Please retry.'); } finally { setBusy(false); locked.current = false; } }
  return <div className="space-y-6"><PageHeader title="Appointment details" description="Review the booking and manage its next steps." back="/appointments">{canManage && a?.appointmentStatus === 'PENDING' && <Button isLoading={busy} onClick={confirm}>Confirm appointment</Button>}{canManage && a && !a.queueEntryId && ['PENDING', 'CONFIRMED'].includes(a.appointmentStatus) && <><Button variant="secondary" onClick={() => setAction('reschedule')}>Reschedule</Button><Button variant="outline" onClick={() => setAction('cancel')}>Cancel appointment</Button></>}{canManage && a?.appointmentStatus === 'CONFIRMED' && a.appointmentDate === clinicToday() && !a.queueEntryId && <ActionLink href={`/queue/check-in?appointmentId=${encodeURIComponent(a.appointmentId)}`}>Check in patient</ActionLink>}</PageHeader><DemoNotice /><ResourceState loading={resource.loading} error={resource.error} retry={resource.reload}>{a ? <AppointmentDetailsCard appointment={a} /> : <Panel title="Appointment not found"><p className="mb-4 text-sm text-text-muted">This reference does not exist in the browser demo records.</p><ActionLink href="/appointments">Back to appointments</ActionLink></Panel>}</ResourceState>{canManage && a && !a.queueEntryId && ['PENDING', 'CONFIRMED'].includes(a.appointmentStatus) && action === 'reschedule' && <RescheduleAppointmentDialog appointment={a} onClose={closeDialog} />}{canManage && a && !a.queueEntryId && ['PENDING', 'CONFIRMED'].includes(a.appointmentStatus) && action === 'cancel' && <CancelAppointmentDialog appointment={a} onClose={closeDialog} />}</div>;
}
