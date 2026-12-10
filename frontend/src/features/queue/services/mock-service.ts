import { z } from 'zod';
import { appointmentBoundary, appointmentStore, demoDoctors, patientName, doctorName } from '@/lib/demo/appointments';
import { clinicToday } from '@/lib/demo/dates';
import { createDemoStore } from '@/lib/demo/store';
import { queueEntrySchema, type QueueEntry, type QueueFilters, type PatientCheckInInput, type QueueStatus, type WaitingRoomDisplay, type QueueService } from '../types';
import { estimateWait, queueSummary } from '../selectors';

export const activeStatuses: QueueStatus[] = ['CALLED', 'IN_CONSULTATION'];
export const transitions: Record<QueueStatus, QueueStatus[]> = { WAITING: ['CALLED', 'SKIPPED', 'CANCELLED'], CALLED: ['IN_CONSULTATION', 'SKIPPED', 'CANCELLED'], IN_CONSULTATION: ['COMPLETED'], COMPLETED: [], SKIPPED: ['WAITING', 'CANCELLED'], CANCELLED: [] };

function seedQueue(): QueueEntry[] {
  const timestamp = new Date().toISOString();
  return appointmentBoundary.list().filter(a => a.appointmentStatus === 'CONFIRMED' && a.appointmentDate === clinicToday() && !a.queueEntryId).slice(0, 3).map((a, i) => ({
    queueEntryId: `DEMO-Q-${i + 1}`, appointmentId: a.appointmentId, patientId: a.patientId, doctorId: a.doctorId,
    appointmentDate: a.appointmentDate, appointmentTime: a.appointmentTime, queueDate: clinicToday(), queueNumber: `A-${String(i + 1).padStart(3, '0')}`,
    checkedInAt: timestamp, queueOrderAt: timestamp, updatedAt: timestamp, queueStatus: 'WAITING',
  }));
}
export const queueStore = createDemoStore('ayucare.demo.queue.v1', z.array(queueEntrySchema), seedQueue);
const order = (a: QueueEntry, b: QueueEntry) => a.queueOrderAt.localeCompare(b.queueOrderAt) || a.queueNumber.localeCompare(b.queueNumber, undefined, { numeric: true });
/** Queue and appointment changes are synchronous, with rollback on write failure. */
function persist(entries: QueueEntry[], appointmentId?: string, status?: 'LINK' | 'COMPLETE' | 'UNLINK', queueEntryId?: string) {
  const before = appointmentBoundary.list();
  if (appointmentId) appointmentBoundary.update(appointmentId, a => status === 'COMPLETE' ? { ...a, appointmentStatus: 'COMPLETED' } : status === 'UNLINK' ? { ...a, queueEntryId: undefined } : { ...a, queueEntryId });
  try { queueStore.write(entries); }
  catch (error) { if (appointmentId) appointmentStore.write(before); throw error; }
}
function readQueue() {
  let existed: boolean;
  try { existed = window.localStorage.getItem(queueStore.key) !== null; } catch { throw new Error('Browser storage is unavailable. Enable local storage and retry.'); }
  const entries = queueStore.read();
  if (existed) return entries;
  const records = appointmentBoundary.list();
  let changed = false;
  const linked = records.map(a => {
    const entry = entries.find(q => q.appointmentId === a.appointmentId && q.queueStatus !== 'CANCELLED');
    if (entry && !a.queueEntryId) { changed = true; return { ...a, queueEntryId: entry.queueEntryId }; } return a;
  });
  if (changed) appointmentStore.write(linked);
  return entries;
}
export function filterQueue(entries: QueueEntry[], filters: Partial<QueueFilters> = {}) {
  const query = filters.search?.trim().toLowerCase();
  const filtered = entries.filter(q => q.queueDate === (filters.date || clinicToday()) && (!filters.doctorId || q.doctorId === filters.doctorId) && (!filters.status || q.queueStatus === filters.status) && (!query || [q.queueNumber, q.appointmentId, patientName(q.patientId), doctorName(q.doctorId)].some(text => text.toLowerCase().includes(query))));
  return filtered.sort(filters.sort === 'appointment' ? (a, b) => a.appointmentTime.localeCompare(b.appointmentTime) || order(a, b) : filters.sort === 'checkIn' ? (a, b) => a.checkedInAt.localeCompare(b.checkedInAt) || order(a, b) : order);
}
export const getQueue = async (filters?: Partial<QueueFilters>) => filterQueue(readQueue(), filters);
export const getQueueEntry = async (id: string) => readQueue().find(q => q.queueEntryId === id) ?? null;
export async function getEligibleAppointments(search = '') {
  const entries = readQueue(); const query = search.trim().toLowerCase();
  return appointmentBoundary.list().filter(a => a.appointmentDate === clinicToday() && a.appointmentStatus === 'CONFIRMED' && !a.queueEntryId && demoDoctors.some(d => d.doctorId === a.doctorId && d.available) && !entries.some(q => q.appointmentId === a.appointmentId && q.queueStatus !== 'CANCELLED') && !entries.some(q => q.patientId === a.patientId && q.queueDate === clinicToday() && ['WAITING', 'CALLED', 'IN_CONSULTATION', 'SKIPPED'].includes(q.queueStatus)) && (!query || [a.appointmentId, patientName(a.patientId), doctorName(a.doctorId)].some(text => text.toLowerCase().includes(query))));
}
export async function checkInPatient(input: PatientCheckInInput): Promise<QueueEntry> {
  const entries = readQueue(); const appointment = appointmentBoundary.find(input.appointmentId);
  if (!appointment || appointment.patientId !== input.patientId) throw new Error('The selected appointment and patient do not match.');
  if (appointment.appointmentStatus !== 'CONFIRMED' || appointment.appointmentDate !== clinicToday()) throw new Error('Only confirmed appointments for today can check in.');
  if (!demoDoctors.some(d => d.doctorId === appointment.doctorId && d.available)) throw new Error('The assigned doctor is unavailable.');
  if (appointment.queueEntryId || entries.some(q => q.appointmentId === input.appointmentId && q.queueStatus !== 'CANCELLED')) throw new Error('This appointment is already checked in.');
  if (entries.some(q => q.patientId === input.patientId && q.queueDate === clinicToday() && ['WAITING', 'CALLED', 'IN_CONSULTATION', 'SKIPPED'].includes(q.queueStatus))) throw new Error('This patient already has an active queue entry.');
  const number = Math.max(0, ...entries.filter(q => q.queueDate === clinicToday()).map(q => Number(q.queueNumber.split('-')[1]))) + 1;
  const timestamp = new Date().toISOString();
  const entry: QueueEntry = { queueEntryId: `DEMO-Q-${crypto.randomUUID()}`, appointmentId: appointment.appointmentId, patientId: appointment.patientId, doctorId: appointment.doctorId, appointmentDate: appointment.appointmentDate, appointmentTime: appointment.appointmentTime, queueDate: clinicToday(), queueNumber: `A-${String(number).padStart(3, '0')}`, queueStatus: 'WAITING', checkedInAt: timestamp, queueOrderAt: timestamp, updatedAt: timestamp };
  persist([...entries, entry], appointment.appointmentId, 'LINK', entry.queueEntryId); return entry;
}
export async function updateQueueStatus(id: string, status: QueueStatus): Promise<QueueEntry> {
  const entries = readQueue(); const entry = entries.find(q => q.queueEntryId === id);
  if (!entry) throw new Error('Queue entry not found.');
  if (entry.queueDate !== clinicToday()) throw new Error('Historical queue entries cannot be changed.');
  if (!transitions[entry.queueStatus].includes(status)) throw new Error(`Invalid transition from ${entry.queueStatus} to ${status}.`);
  if (activeStatuses.includes(status) && entries.some(q => q.queueEntryId !== id && q.queueDate === entry.queueDate && q.doctorId === entry.doctorId && activeStatuses.includes(q.queueStatus))) throw new Error('This doctor already has a called patient or active consultation.');
  const now = new Date().toISOString();
  const tail = new Date(Math.max(Date.now(), ...entries.map(q => Date.parse(q.queueOrderAt) + 1))).toISOString();
  const updated: QueueEntry = { ...entry, queueStatus: status, updatedAt: now, ...status === 'WAITING' ? { queueOrderAt: tail } : {}, ...status === 'CALLED' ? { calledAt: now } : {}, ...status === 'IN_CONSULTATION' ? { consultationStartedAt: now } : {}, ...status === 'COMPLETED' ? { completedAt: now } : {} };
  persist(entries.map(q => q.queueEntryId === id ? updated : q), entry.appointmentId, status === 'COMPLETED' ? 'COMPLETE' : status === 'CANCELLED' ? 'UNLINK' : 'LINK', id);
  return updated;
}
export async function callNextPatient(doctorId: string) {
  if (!demoDoctors.some(d => d.doctorId === doctorId && d.available)) throw new Error('Select an available doctor.');
  const entries = await getQueue({ doctorId });
  if (entries.some(q => activeStatuses.includes(q.queueStatus))) throw new Error('Complete or skip the current patient before calling next.');
  const next = entries.filter(q => q.queueStatus === 'WAITING').sort(order)[0];
  if (!next) throw new Error('No waiting patients for this doctor.');
  return updateQueueStatus(next.queueEntryId, 'CALLED');
}
export async function getEstimatedWaitingTime(id: string) {
  const entry = await getQueueEntry(id); if (!entry) throw new Error('Queue entry not found.');
  return estimateWait(entry, readQueue());
}
export async function getWaitingRoomDisplay(): Promise<WaitingRoomDisplay> {
  const entries = await getQueue(); const summary = queueSummary(entries);
  const room = (doctorId: string) => demoDoctors.find(d => d.doctorId === doctorId)?.room ?? 'Consultation room';
  return {
    date: clinicToday(),
    current: entries.filter(q => activeStatuses.includes(q.queueStatus)).map(q => ({ queueNumber: q.queueNumber, doctorName: doctorName(q.doctorId), room: room(q.doctorId), status: q.queueStatus })),
    upcoming: entries.filter(q => q.queueStatus === 'WAITING').slice(0, 6).map(q => ({ queueNumber: q.queueNumber, room: room(q.doctorId), estimatedMinutes: estimateWait(q, entries).estimatedMinutes })),
    progress: summary.progress, waiting: summary.waiting, completed: summary.completed, updatedAt: new Date().toISOString(),
  };
}
export const queueService: QueueService = { getQueue, getQueueEntry, getEligibleAppointments, checkInPatient, callNextPatient, updateQueueStatus, getEstimatedWaitingTime, getWaitingRoomDisplay };
