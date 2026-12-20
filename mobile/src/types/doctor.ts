import { z } from 'zod';

import { IsoDateSchema, TimeSchema } from './common';

/** Public-safe doctor info a patient may see. */
export const DoctorSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  specialty: z.string(),
  doctorLetter: z.string().optional(),
  nextAvailableDate: IsoDateSchema.nullable().optional(),
});
export type Doctor = z.infer<typeof DoctorSchema>;

export const SlotSchema = z.object({
  time: TimeSchema,
  available: z.boolean(),
});
export type Slot = z.infer<typeof SlotSchema>;

export const DayAvailabilitySchema = z.object({
  date: IsoDateSchema,
  freeCount: z.number().int(),
});
export type DayAvailability = z.infer<typeof DayAvailabilitySchema>;
