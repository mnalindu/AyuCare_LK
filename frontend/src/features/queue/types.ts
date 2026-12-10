import { z } from 'zod';
import type { AppointmentRecord } from '@/types/scheduling';
export const queueStatuses = ['WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'SKIPPED', 'CANCELLED'] as const;
export type QueueStatus = typeof queueStatuses[number];
export const queueEntrySchema = z.object({
  queueEntryId: z.string(), appointmentId: z.string(), patientId: z.string(), doctorId: z.string(),
  appointmentDate: z.string(), appointmentTime: z.string(), queueDate: z.string(), queueNumber: z.string(),
  checkedInAt: z.string(), queueOrderAt: z.string(), updatedAt: z.string(), queueStatus: z.enum(queueStatuses),
  calledAt: z.string().optional(), consultationStartedAt: z.string().optional(), completedAt: z.string().optional(),
});
export type QueueEntry = z.infer<typeof queueEntrySchema>;
export interface QueueFilters { search: string; doctorId: string; status: string; date: string; sort: 'position' | 'appointment' | 'checkIn' }
export interface PatientCheckInInput { appointmentId: string; patientId: string }
export interface QueueSummary { total: number; waiting: number; active: number; completed: number; skipped: number; cancelled: number; progress: number }
export interface EstimatedWaitingTime { queueEntryId: string; position: number; estimatedMinutes: number; isEstimate: true }
export interface WaitingRoomDisplay {
  date: string; current: { queueNumber: string; doctorName: string; room: string; status: QueueStatus }[];
  upcoming: { queueNumber: string; room: string; estimatedMinutes: number }[];
  progress: number; waiting: number; completed: number; updatedAt: string;
}
export interface QueueService {
  getQueue(filters?: Partial<QueueFilters>): Promise<QueueEntry[]>;
  getQueueEntry(id: string): Promise<QueueEntry | null>;
  getEligibleAppointments(search?: string): Promise<AppointmentRecord[]>;
  checkInPatient(input: PatientCheckInInput): Promise<QueueEntry>;
  callNextPatient(doctorId: string): Promise<QueueEntry>;
  updateQueueStatus(id: string, status: QueueStatus): Promise<QueueEntry>;
  getEstimatedWaitingTime(id: string): Promise<EstimatedWaitingTime>;
  getWaitingRoomDisplay(): Promise<WaitingRoomDisplay>;
}
