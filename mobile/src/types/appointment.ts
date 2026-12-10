import { z } from 'zod';

import { IsoDateSchema, TimeSchema } from './common';

/** Shared with the staff web app. UPPER_SNAKE like Prisma enums. */
export const AppointmentStatusSchema = z.enum([
  'REQUESTED',
  'CONFIRMED',
  'CHECKED_IN',
  'IN_CONSULTATION',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]);
export type AppointmentStatus = z.infer<typeof AppointmentStatusSchema>;

export const ACTIVE_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'REQUESTED',
  'CONFIRMED',
  'CHECKED_IN',
  'IN_CONSULTATION',
];

export const StatusEventSchema = z.object({
  status: AppointmentStatusSchema,
  at: z.string(),
});
export type StatusEvent = z.infer<typeof StatusEventSchema>;

/** Appointment as the patient sees it (`/me/appointments`). */
export const AppointmentSchema = z.object({
  id: z.string(),
  doctor: z.object({ id: z.string(), fullName: z.string(), specialty: z.string() }),
  date: IsoDateSchema,
  time: TimeSchema,
  reason: z.string().nullable(),
  status: AppointmentStatusSchema,
  canCancel: z.boolean(),
  canReschedule: z.boolean(),
  history: z.array(StatusEventSchema).optional(),
  createdAt: z.string(),
});
export type Appointment = z.infer<typeof AppointmentSchema>;

export const DoctorAppointmentActionSchema = z.enum(['MARK_COMPLETED', 'MARK_NO_SHOW']);
export type DoctorAppointmentAction = z.infer<typeof DoctorAppointmentActionSchema>;

/** Appointment as the doctor sees it (`/doctor/appointments`). */
export const DoctorAppointmentSchema = z.object({
  id: z.string(),
  date: IsoDateSchema,
  time: TimeSchema,
  reason: z.string().nullable(),
  status: AppointmentStatusSchema,
  patient: z.object({ id: z.string(), fullName: z.string() }),
  allowedActions: z.array(DoctorAppointmentActionSchema),
});
export type DoctorAppointment = z.infer<typeof DoctorAppointmentSchema>;

export type BookAppointmentInput = {
  doctorId: string;
  date: string;
  time: string;
  reason?: string;
};
