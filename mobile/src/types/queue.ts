import { z } from 'zod';

import { TimestampSchema } from './common';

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
  updatedAt: TimestampSchema,
});
export type PatientQueue = z.infer<typeof PatientQueueSchema>;
