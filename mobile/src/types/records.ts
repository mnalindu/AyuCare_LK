import { z } from 'zod';

import { DoctorRefSchema, IsoDateSchema, TimeSchema, TimestampSchema } from './common';

/** `released` is false until the doctor has signed the visit; then there is no clinical text. */
export const VisitSummarySchema = z.object({
  id: z.string(),
  date: IsoDateSchema,
  time: TimeSchema,
  doctor: DoctorRefSchema,
  released: z.boolean(),
  diagnosis: z.string().nullable(),
});
export type VisitSummary = z.infer<typeof VisitSummarySchema>;

export const VitalSignSchema = z.object({ code: z.string(), label: z.string(), value: z.number(), unit: z.string().nullable() });
export type VitalSign = z.infer<typeof VitalSignSchema>;

export const VisitDetailSchema = VisitSummarySchema.extend({
  complaints: z.string().nullable(),
  findings: z.string().nullable(),
  vitals: z.array(VitalSignSchema),
  prescriptionIds: z.array(z.string()),
  labReportIds: z.array(z.string()),
  billId: z.string().nullable(),
});
export type VisitDetail = z.infer<typeof VisitDetailSchema>;

export const AllergySchema = z.object({
  id: z.string(),
  substance: z.string(),
  reaction: z.string().nullable(),
  severity: z.enum(['MILD', 'MODERATE', 'SEVERE']).nullable(),
});
export type Allergy = z.infer<typeof AllergySchema>;

/** An empty allergy list means "nothing recorded", never "no allergies". */
export const HealthSummarySchema = z.object({
  allergies: z.array(AllergySchema),
  allergiesReviewedAt: TimestampSchema.nullable(),
  history: z.array(z.object({ id: z.string(), summary: z.string(), recordedAt: TimestampSchema })),
});
export type HealthSummary = z.infer<typeof HealthSummarySchema>;

/** Shown exactly as issued; the app never changes or explains a dose. */
export const PrescriptionItemSchema = z.object({
  id: z.string(),
  medicineName: z.string(),
  strength: z.string().nullable(),
  dose: z.string(),
  route: z.string().nullable(),
  frequency: z.string(),
  durationDays: z.number().int().nullable(),
  quantity: z.number().nullable(),
  instructions: z.string().nullable(),
});
export type PrescriptionItem = z.infer<typeof PrescriptionItemSchema>;

export const PrescriptionSchema = z.object({
  id: z.string(),
  number: z.string(),
  issuedAt: TimestampSchema,
  doctor: DoctorRefSchema,
  visitId: z.string(),
  notes: z.string().nullable(),
  items: z.array(PrescriptionItemSchema),
  pharmacyOrderId: z.string().nullable(),
});
export type Prescription = z.infer<typeof PrescriptionSchema>;

/** The flag comes from the server; the app never works one out. */
export const LabResultSchema = z.object({
  code: z.string(),
  name: z.string(),
  value: z.string(),
  numericValue: z.number().nullable(),
  unit: z.string().nullable(),
  referenceRange: z.string().nullable(),
  flag: z.enum(['LOW', 'HIGH', 'ABNORMAL']).nullable(),
});
export type LabResult = z.infer<typeof LabResultSchema>;

/** `results` is empty until the status is RELEASED. */
export const LabReportSchema = z.object({
  id: z.string(),
  number: z.string(),
  title: z.string(),
  status: z.enum(['ORDERED', 'COLLECTED', 'PROCESSING', 'RELEASED']),
  orderedAt: TimestampSchema,
  releasedAt: TimestampSchema.nullable(),
  doctor: z.object({ id: z.string(), fullName: z.string() }).nullable(),
  comment: z.string().nullable(),
  results: z.array(LabResultSchema),
});
export type LabReport = z.infer<typeof LabReportSchema>;

/** Released results with the same test and the same unit, oldest first. */
export const LabTrendSchema = z.object({
  testCode: z.string(),
  name: z.string(),
  unit: z.string(),
  points: z.array(z.object({ at: TimestampSchema, value: z.number() })),
});
export type LabTrend = z.infer<typeof LabTrendSchema>;
