import { z } from 'zod';

import { TimestampSchema } from './common';

export const RelationshipSchema = z.enum(['CHILD', 'PARENT', 'SPOUSE', 'OTHER']);
export type Relationship = z.infer<typeof RelationshipSchema>;

/** Name and patient id stay `null` until hospital staff have approved the link. */
export const FamilyLinkSchema = z.object({
  id: z.string(),
  patientId: z.string().nullable(),
  fullName: z.string().nullable(),
  relationship: RelationshipSchema,
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'REVOKED', 'EXPIRED']),
  expiresAt: TimestampSchema.nullable(),
});
export type FamilyLink = z.infer<typeof FamilyLinkSchema>;

export type FamilyLinkInput = { patientNumber: string; dateOfBirth: string; relationship: Relationship };
