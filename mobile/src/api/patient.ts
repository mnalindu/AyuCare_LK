import { z } from 'zod';

import {
  AppointmentSchema,
  DayAvailabilitySchema,
  DoctorSchema,
  paginatedSchema,
  PatientProfileSchema,
  SlotSchema,
} from '@/types';

import { apiFetch } from './client';
import type { PatientApi } from './contract';

/** Real backend adapter — patient endpoints (BACKEND_REQUIREMENTS §3). Scoped by JWT, never by id. */
const AppointmentPage = paginatedSchema(AppointmentSchema);

export const realPatientApi: PatientApi = {
  getProfile: () => apiFetch('/me', { schema: PatientProfileSchema }),

  updateProfile: (input) => apiFetch('/me/profile', { method: 'PATCH', body: input, schema: PatientProfileSchema }),

  async listAppointments(scope) {
    const page = await apiFetch('/me/appointments', {
      query: { scope, page: 1, limit: 100 },
      schema: AppointmentPage,
    });
    return page.items;
  },

  getAppointment: (id) => apiFetch(`/me/appointments/${encodeURIComponent(id)}`, { schema: AppointmentSchema }),

  bookAppointment: (input) => apiFetch('/me/appointments', { method: 'POST', body: input, schema: AppointmentSchema }),

  cancelAppointment: (id, reason) =>
    apiFetch(`/me/appointments/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: reason ? { reason } : {},
      schema: AppointmentSchema,
    }),

  rescheduleAppointment: (id, input) =>
    apiFetch(`/me/appointments/${encodeURIComponent(id)}/reschedule`, {
      method: 'POST',
      body: input,
      schema: AppointmentSchema,
    }),

  listDoctors: () => apiFetch('/doctors', { schema: z.array(DoctorSchema) }),

  getDoctorAvailability: (doctorId, from, to) =>
    apiFetch(`/doctors/${encodeURIComponent(doctorId)}/availability`, {
      query: { from, to },
      schema: z.array(DayAvailabilitySchema),
    }),

  getSlots: (doctorId, date) =>
    apiFetch(`/doctors/${encodeURIComponent(doctorId)}/slots`, { query: { date }, schema: z.array(SlotSchema) }),
};
