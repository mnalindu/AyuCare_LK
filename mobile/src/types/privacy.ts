import { z } from 'zod';

import { TimestampSchema } from './common';

/** One signed-in phone. */
export const DeviceSessionSchema = z.object({
  id: z.string(),
  deviceName: z.string().nullable(),
  createdAt: TimestampSchema,
  lastUsedAt: TimestampSchema,
  current: z.boolean(),
});
export type DeviceSession = z.infer<typeof DeviceSessionSchema>;

/** Who opened the record: the role, never a name. */
export const AccessLogEntrySchema = z.object({ id: z.string(), actorRole: z.string(), action: z.string(), at: TimestampSchema });
export type AccessLogEntry = z.infer<typeof AccessLogEntrySchema>;

export const ConsentSchema = z.object({
  requiredVersion: z.string(),
  acceptedVersion: z.string().nullable(),
  acceptedAt: TimestampSchema.nullable(),
});
export type Consent = z.infer<typeof ConsentSchema>;

export const PatientRequestSchema = z.object({
  id: z.string(),
  type: z.enum(['CORRECTION', 'DATA_COPY', 'CLOSE_ACCOUNT']),
  status: z.enum(['PENDING', 'COMPLETED', 'REJECTED']),
  message: z.string().nullable(),
  createdAt: TimestampSchema,
  decidedAt: TimestampSchema.nullable(),
});
export type PatientRequest = z.infer<typeof PatientRequestSchema>;

export type CorrectionInput = { type: 'CORRECTION'; message: string; relatedType?: string; relatedId?: string };
/** The last two also need the proof of `POST /auth/patient/reauth`. */
export type PatientRequestInput = CorrectionInput | { type: 'DATA_COPY' } | { type: 'CLOSE_ACCOUNT' };

/** Short proof that the password was entered again. Kept in memory only. */
export const ReauthResultSchema = z.object({ reauthToken: z.string(), expiresIn: z.number().int() });
export type ReauthResult = z.infer<typeof ReauthResultSchema>;
