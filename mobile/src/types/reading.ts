import { z } from 'zod';

import { TimestampSchema } from './common';

export const ReadingTypeSchema = z.enum(['BLOOD_PRESSURE', 'BLOOD_SUGAR', 'WEIGHT', 'TEMPERATURE', 'PULSE']);
export type ReadingType = z.infer<typeof ReadingTypeSchema>;

/** A value the patient wrote down. `value2` is only for blood pressure (the lower number). */
export const HealthReadingSchema = z.object({
  id: z.string(),
  type: ReadingTypeSchema,
  value: z.number(),
  value2: z.number().nullable(),
  unit: z.string(),
  takenAt: TimestampSchema,
  note: z.string().nullable(),
});
export type HealthReading = z.infer<typeof HealthReadingSchema>;

type Range = readonly [min: number, max: number];

/** Limits against typing mistakes, per type and unit. They are not medical limits. */
export const READING_LIMITS: Readonly<Record<ReadingType, Readonly<Record<string, { value: Range; value2?: Range }>>>> = {
  BLOOD_PRESSURE: { mmHg: { value: [40, 300], value2: [20, 200] } },
  BLOOD_SUGAR: { 'mg/dL': { value: [10, 1000] }, 'mmol/L': { value: [0.5, 55] } },
  WEIGHT: { kg: { value: [0.5, 400] } },
  TEMPERATURE: { '°C': { value: [25, 45] } },
  PULSE: { bpm: { value: [20, 300] } },
};

const within = (value: number, [min, max]: Range) => value >= min && value <= max;

export const ReadingInputSchema = HealthReadingSchema.omit({ id: true }).superRefine((r, ctx) => {
  const limits = READING_LIMITS[r.type][r.unit];
  if (!limits) {
    ctx.addIssue({ code: 'custom', path: ['unit'], message: 'UNIT' });
    return;
  }
  if (!within(r.value, limits.value)) ctx.addIssue({ code: 'custom', path: ['value'], message: 'RANGE' });
  const second = limits.value2;
  const secondOk = second ? r.value2 !== null && within(r.value2, second) && r.value > r.value2 : r.value2 === null;
  if (!secondOk) ctx.addIssue({ code: 'custom', path: ['value2'], message: 'RANGE' });
});
export type ReadingInput = z.infer<typeof ReadingInputSchema>;
