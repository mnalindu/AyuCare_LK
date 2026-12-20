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

export type ClaimVerifyInput = {
  patientNumber: string;
  dateOfBirth: string;
  phone: string;
};

export type ClaimAccountInput = ClaimVerifyInput & {
  email: string;
  password: string;
};
