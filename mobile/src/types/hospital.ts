import { z } from 'zod';

import { IsoDateSchema, TimeSchema, TimestampSchema } from './common';

/** What this branch offers in the app. A feature that is off is hidden everywhere. */
export const BranchFeaturesSchema = z.object({
  pharmacy: z.boolean(),
  labs: z.boolean(),
  bills: z.boolean(),
  family: z.boolean(),
  push: z.boolean(),
  onlinePayment: z.boolean(),
  delivery: z.boolean(),
});
export type BranchFeatures = z.infer<typeof BranchFeaturesSchema>;
export type BranchFeature = keyof BranchFeatures;

/** `GET /public/branch`. Details the hospital did not give are `null`. */
export const BranchInfoSchema = z.object({
  name: z.string(),
  chainName: z.string().nullable(),
  city: z.string(),
  contact: z.object({
    phone: z.string().nullable(),
    email: z.string().nullable(),
    address: z.string().nullable(),
    emergencyPhone: z.string().nullable(),
  }),
  location: z.object({ latitude: z.number(), longitude: z.number() }).nullable(),
  openingHours: z.array(z.object({ day: z.number().int().min(0).max(6), open: TimeSchema, close: TimeSchema })),
  departments: z.array(z.object({ name: z.string(), description: z.string().nullable() })),
  services: z.array(z.string()),
  features: BranchFeaturesSchema,
  updatedAt: TimestampSchema,
});
export type BranchInfo = z.infer<typeof BranchInfoSchema>;

/** `GET /public/doctors/:id/today`. No patient data: only numbers. */
export const DoctorTodaySchema = z.object({
  doctorId: z.string(),
  date: IsoDateSchema,
  session: z.enum(['NOT_WORKING', 'NOT_STARTED', 'RUNNING', 'ENDED']),
  startsAt: TimeSchema.nullable(),
  endsAt: TimeSchema.nullable(),
  nowServing: z.string().nullable(),
  waitingCount: z.number().int().min(0),
  estimatedWaitMinutes: z.number().nullable(),
  updatedAt: TimestampSchema,
});
export type DoctorToday = z.infer<typeof DoctorTodaySchema>;

/** `GET /me/appointments/:id/pass`. The token is short-lived and says nothing about the patient. */
export const VisitPassSchema = z.object({
  token: z.string(),
  shortCode: z.string(),
  expiresAt: TimestampSchema,
  appointmentId: z.string(),
});
export type VisitPass = z.infer<typeof VisitPassSchema>;

export type FeedbackInput = { rating: 1 | 2 | 3 | 4 | 5; comment?: string };
