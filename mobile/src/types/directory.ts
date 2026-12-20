import { z } from 'zod';

import { CentsSchema } from './common';

/** A hospital group, e.g. a chain with several branches. */
export const HospitalChainSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  /** True for bundled sample configuration (not a confirmed partner). */
  isSample: z.boolean(),
});
export type HospitalChain = z.infer<typeof HospitalChainSchema>;

/** Contact fields come only from the directory. Never invented. */
export const BranchContactSchema = z.object({
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
});
export type BranchContact = z.infer<typeof BranchContactSchema>;

/** One branch = one AyuCare system with its own backend URL and database. */
export const BranchSchema = z.object({
  id: z.string().min(1),
  chainId: z.string().min(1),
  name: z.string().min(1),
  city: z.string(),
  apiBaseUrl: z.url(),
  services: z.array(z.string()),
  contact: BranchContactSchema.nullable(),
  isActive: z.boolean(),
  isSample: z.boolean(),
});
export type Branch = z.infer<typeof BranchSchema>;

/** The directory JSON (`EXPO_PUBLIC_DIRECTORY_URL`) or the bundled sample. */
export const DirectorySchema = z.object({
  chains: z.array(HospitalChainSchema),
  branches: z.array(BranchSchema),
});
export type Directory = z.infer<typeof DirectorySchema>;

/** Public, no-PII doctor info from `GET /public/doctors`. */
export const PublicDoctorSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  specialty: z.string(),
  /** Weekdays the doctor usually sees patients (0 = Sunday ... 6 = Saturday), when the branch publishes them. */
  availableDays: z.array(z.number().int().min(0).max(6)).optional(),
  room: z.string().nullable().optional(),
  feeCents: CentsSchema.nullable().optional(),
});
export type PublicDoctor = z.infer<typeof PublicDoctorSchema>;
