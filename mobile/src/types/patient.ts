import { z } from 'zod';

import { IsoDateSchema } from './common';

export const PatientProfileSchema = z.object({
  id: z.string(),
  patientNumber: z.string(),
  fullName: z.string(),
  dateOfBirth: IsoDateSchema,
  phone: z.string(),
  email: z.string().nullable(),
  address: z.string().nullable(),
});
export type PatientProfile = z.infer<typeof PatientProfileSchema>;

export type UpdateProfileInput = {
  phone: string;
  email: string;
  address: string;
};

/** Minimal summary a doctor may see for a patient booked with them. Fields appear only if the API sends them. */
export const PatientSummarySchema = z.object({
  id: z.string(),
  fullName: z.string(),
  age: z.number().nullable().optional(),
  gender: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  allergies: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});
export type PatientSummary = z.infer<typeof PatientSummarySchema>;

export type ClaimVerifyInput = {
  patientNumber: string;
  dateOfBirth: string;
  phone: string;
};

export type ClaimAccountInput = ClaimVerifyInput & {
  email: string;
  password: string;
};
