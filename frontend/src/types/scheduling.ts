import { z } from 'zod';

export const appointmentStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;
export type AppointmentStatus = typeof appointmentStatuses[number];
export const appointmentRecordSchema = z.object({
  appointmentId: z.string(), patientId: z.string(), doctorId: z.string(),
  appointmentDate: z.string(), appointmentTime: z.string(),
  appointmentStatus: z.enum(appointmentStatuses),
  consultationType: z.string(), reason: z.string(),
  createdAt: z.string(), updatedAt: z.string(), cancellationReason: z.string().optional(),
  queueEntryId: z.string().optional(),
});
export type AppointmentRecord = z.infer<typeof appointmentRecordSchema>;
export interface PatientOption { patientId: string; name: string; age: number }
export interface DoctorOption { doctorId: string; name: string; specialty: string; room: string; available: boolean }
/** The only appointment boundary used by queue. No member feature imports. */
export interface AppointmentQueueBoundary {
  list(): AppointmentRecord[];
  find(appointmentId: string): AppointmentRecord | undefined;
  update(appointmentId: string, change: (record: AppointmentRecord) => AppointmentRecord): AppointmentRecord;
}
