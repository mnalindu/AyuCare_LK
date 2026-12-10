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

/** The signed-in doctor's own profile (`GET /doctor/me`). */
export const DoctorProfileSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  specialty: z.string().nullable().optional(),
  doctorLetter: z.string().nullable().optional(),
  registrationNumber: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  consultationMinutes: z.number().nullable().optional(),
});
export type DoctorProfile = z.infer<typeof DoctorProfileSchema>;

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

export const ScheduleSlotSchema = z.object({
  time: TimeSchema,
  booked: z.boolean(),
  /** Initials only, e.g. "K.P." Never a full name. */
  patientInitials: z.string().nullable().optional(),
});
export type ScheduleSlot = z.infer<typeof ScheduleSlotSchema>;

export const ScheduleDaySchema = z.object({
  date: IsoDateSchema,
  available: z.boolean(),
  note: z.string().nullable().optional(),
  blocks: z.array(z.object({ start: TimeSchema, end: TimeSchema })),
  bookedCount: z.number().int(),
  freeCount: z.number().int(),
  slots: z.array(ScheduleSlotSchema),
});
export type ScheduleDay = z.infer<typeof ScheduleDaySchema>;

export const ScheduleSchema = z.object({ days: z.array(ScheduleDaySchema) });
export type Schedule = z.infer<typeof ScheduleSchema>;
