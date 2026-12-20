import { z } from 'zod';

import { IsoDateSchema, TimeSchema, TimestampSchema } from './common';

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
  at: TimestampSchema,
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
  createdAt: TimestampSchema,
});
export type Appointment = z.infer<typeof AppointmentSchema>;

export type BookAppointmentInput = {
  doctorId: string;
  date: string;
  time: string;
  reason?: string;
};
