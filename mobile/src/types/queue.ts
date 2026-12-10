import { z } from 'zod';

import { IsoDateSchema } from './common';

export const QueueStatusSchema = z.enum([
  'NOT_CHECKED_IN',
  'WAITING',
  'CALLED',
  'IN_CONSULTATION',
  'COMPLETED',
  'SKIPPED',
]);
export type QueueStatus = z.infer<typeof QueueStatusSchema>;

export const QueuePrioritySchema = z.enum(['URGENT', 'PREGNANT', 'SENIOR', 'NORMAL']);
export type QueuePriority = z.infer<typeof QueuePrioritySchema>;

/** The patient's own queue entry today (`GET /me/queue`). Never contains other patients' data. */
export const PatientQueueSchema = z.object({
  appointmentId: z.string(),
  doctorName: z.string(),
  queueNumber: z.string(),
  status: QueueStatusSchema,
  patientsAhead: z.number().int().min(0),
  estimatedWaitMinutes: z.number().nullable(),
  /** 0..1 share of today's queue already seen; optional. */
  progress: z.number().min(0).max(1).nullable().optional(),
  updatedAt: z.string(),
});
export type PatientQueue = z.infer<typeof PatientQueueSchema>;

export const QueueActionSchema = z.enum(['START', 'COMPLETE', 'SKIP']);
export type QueueAction = z.infer<typeof QueueActionSchema>;

export const QueueEntrySchema = z.object({
  id: z.string(),
  queueNumber: z.string(),
  /** First name + initial only, e.g. "Kasun P." */
  patientDisplayName: z.string(),
  priority: QueuePrioritySchema,
  status: QueueStatusSchema,
  checkedInAt: z.string().nullable(),
  allowedActions: z.array(QueueActionSchema),
});
export type QueueEntry = z.infer<typeof QueueEntrySchema>;

/** The doctor's own queue today (`GET /doctor/queue`). */
export const DoctorQueueSchema = z.object({
  date: IsoDateSchema,
  entries: z.array(QueueEntrySchema),
  current: QueueEntrySchema.nullable(),
  canCallNext: z.boolean(),
  callNextBlockedReason: z.enum(['NONE_WAITING', 'IN_CONSULTATION']).nullable(),
  avgConsultMinutes: z.number().nullable().optional(),
  updatedAt: z.string(),
});
export type DoctorQueue = z.infer<typeof DoctorQueueSchema>;
