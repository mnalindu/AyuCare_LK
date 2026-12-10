import { z } from 'zod';

import { DoctorAppointmentSchema, DoctorProfileSchema, PatientSummarySchema, ScheduleSchema } from '@/types';

import { apiFetch } from './client';
import type { DoctorApi } from './contract';

/** Real backend adapter — doctor endpoints (BACKEND_REQUIREMENTS §4). Scoped to the signed-in doctor. */
export const realDoctorApi: DoctorApi = {
  getProfile: () => apiFetch('/doctor/me', { schema: DoctorProfileSchema }),

  listAppointments: ({ from, to, q }) =>
    apiFetch('/doctor/appointments', { query: { from, to, q }, schema: z.array(DoctorAppointmentSchema) }),

  getAppointment: (id) =>
    apiFetch(`/doctor/appointments/${encodeURIComponent(id)}`, { schema: DoctorAppointmentSchema }),

  getPatientSummary: (patientId) =>
    apiFetch(`/doctor/patients/${encodeURIComponent(patientId)}/summary`, { schema: PatientSummarySchema }),

  updateAppointmentStatus: (id, action) =>
    apiFetch(`/doctor/appointments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status: action === 'MARK_COMPLETED' ? 'COMPLETED' : 'NO_SHOW' },
      schema: DoctorAppointmentSchema,
    }),

  getSchedule: (from, to) => apiFetch('/doctor/schedule', { query: { from, to }, schema: ScheduleSchema }),
};
