import { z } from 'zod';
import { clinicToday, validDate } from '@/lib/demo/dates';
export const bookingSchema = z.object({
  patientId: z.string().min(1, 'Select a patient.'),
  doctorId: z.string().min(1, 'Select a doctor.'),
  appointmentDate: z.string().refine(validDate, 'Enter a valid date.').refine(date => date >= clinicToday(), 'Choose today or a future date.'),
  appointmentTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Select an available time slot.'),
  consultationType: z.enum(['General consultation', 'Follow-up', 'Routine review']),
  reason: z.string().trim().min(3, 'Enter a reason of at least 3 characters.').max(500, 'Use at most 500 characters.'),
});
export type BookingValues = z.infer<typeof bookingSchema>;
