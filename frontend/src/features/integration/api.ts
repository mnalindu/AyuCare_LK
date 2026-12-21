import { clientFetch } from '@/lib/api/http-client';
import { getPatients } from '@/features/patients/services/patient-client';
import type { Patient } from '@/types/patient';

export type AppointmentStatus = 'SCHEDULED' | 'CHECKED_IN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type QueueStatus = 'WAITING' | 'CALLED' | 'IN_CONSULTATION' | 'COMPLETED' | 'SKIPPED' | 'CANCELLED';
export interface Appointment { id: string; patientId: string; doctorId: string; scheduleId: string | null; startsAt: string; endsAt: string; status: AppointmentStatus; reason: string | null; cancellationReason: string | null; createdAt: string; updatedAt: string }
export interface Schedule { id: string; doctorId: string; dayOfWeek: number; startMinute: number; endMinute: number; isActive: boolean }
export interface Prediction { estimatedStartAt: string | null; estimatedWaitMinutes: number; waitingAhead: number; baselineMinutes: number; activeRemainingMinutes: number; sampleCount: number; basis: string; generatedAt: string; isEstimate: true }
export interface QueueEntry { id: string; appointmentId: string; patientId: string; doctorId: string; queueDate: string; position: number; status: QueueStatus; isWalkIn: boolean; checkedInAt: string; calledAt: string | null; consultationStartedAt: string | null; completedAt: string | null; prediction: Prediction | null }
export interface Encounter { id: string; appointmentId: string; queueEntryId: string | null; patientId: string; doctorId: string; status: 'OPEN' | 'SIGNED' | 'CANCELLED'; complaints: string | null; notes: string | null; findings: string | null; diagnosis: string | null; vitalSigns: Record<string, number> | null; observations: Record<string, string | number | boolean> | null; startedAt: string; endedAt: string | null; signedAt: string | null; prescriptions?: Prescription[] }
export interface PrescriptionItem { id: string; prescriptionId: string; lineNumber: number; medicineName: string; strength: string | null; dose: string; route: string | null; frequency: string; durationDays: number | null; quantity: number | null; instructions: string | null }
export interface Prescription { id: string; encounterId: string; patientId: string; doctorId: string; status: 'DRAFT' | 'ISSUED' | 'CANCELLED'; notes: string | null; issuedAt: string | null; authoredById: string | null; finalizedById: string | null; items: PrescriptionItem[] }
export interface HistoryEntry { id: string; patientId: string; recordedById: string; summary: string; createdAt: string }
export interface AssignedPatient { id: string; patientNumber: number; fullName: string }
export interface Page<T> { items: T[]; total: number; page: number; limit: number; totalPages: number }
export interface WaitingRoom { date: string; entries: { queueNumber: number; status: QueueStatus; estimatedWaitMinutes: number }[]; notice: string }

const base = '/api/backend/';
export function api<T>(path: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  return clientFetch<T>(base + path.replace(/^\//, ''), { method, body: body === undefined ? undefined : JSON.stringify(body) });
}
export const query = (values: Record<string, string | number | undefined>) => new URLSearchParams(Object.entries(values).filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== '').map(([key, value]) => [key, String(value)])).toString();
export async function allPages<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const separator = path.includes('?') ? '&' : '?';
    const result = await api<Page<T>>(`${path}${separator}page=${page}&limit=100`);
    items.push(...result.items);
    if (page >= result.totalPages || !result.items.length) return items;
  }
  throw new Error('Too many pages to display. Narrow your search.');
}
export const listAppointments = (filters: Record<string, string | undefined> = {}) => allPages<Appointment>(`appointments?${query(filters)}`);
export const getAppointment = (id: string) => api<Appointment>(`appointments/${encodeURIComponent(id)}`);
export const listQueue = (filters: Record<string, string | undefined> = {}) => allPages<QueueEntry>(`queue?${query(filters)}`);
export const listSchedules = () => api<Schedule[]>('doctor-schedules');
export const getAvailability = (doctorId: string, date: string) => api<{ doctorId: string; date: string; slots: string[] }>(`doctor-schedules/availability?${query({ doctorId, date })}`);
export async function listPatients(): Promise<Patient[]> {
  const items: Patient[] = [];
  for (let page = 1; page <= 20; page++) {
    const result = await getPatients({ page, limit: 100 });
    items.push(...result.items);
    if (page >= result.totalPages || !result.items.length) return items;
  }
  throw new Error('Too many patients to display. Use patient search.');
}
export function clinicDate(value: string): string { return new Date(new Date(value).getTime() + 330 * 60_000).toISOString().slice(0, 10); }
export function clinicTime(value: string): string { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value)); }
export function clinicToday(): string { return clinicDate(new Date().toISOString()); }
export function slotInterval(date: string, time: string) {
  const start = new Date(`${date}T${time}:00+05:30`);
  if (Number.isNaN(start.getTime())) throw new Error('Choose a valid date and time.');
  return { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + 30 * 60_000).toISOString() };
}
export function doctorLabel(id: string): string { return `Doctor ${id.slice(0, 8)}`; }
