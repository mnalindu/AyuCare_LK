import { clientFetch } from '@/lib/api/http-client';
import type { AppointmentService, Appointment, DoctorOption, PatientOption, DoctorSchedule, TimeSlot } from '../types';
/** Proposed BFF endpoints only. Not selected by the UI; no mock fallback. */
export function createAppointmentHttpAdapter(basePath = '/api/scheduling'): AppointmentService {
  const id = encodeURIComponent;
  const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
  return {
    getAppointments: filters => clientFetch<Appointment[]>(`${basePath}/appointments?${new URLSearchParams(Object.entries(filters ?? {}).filter(([, v]) => !!v))}`),
    getAppointmentById: appointmentId => clientFetch<Appointment | null>(`${basePath}/appointments/${id(appointmentId)}`),
    createAppointment: input => clientFetch<Appointment>(`${basePath}/appointments`, json('POST', input)),
    confirmAppointment: appointmentId => clientFetch<Appointment>(`${basePath}/appointments/${id(appointmentId)}/confirm`, json('POST')),
    rescheduleAppointment: input => clientFetch<Appointment>(`${basePath}/appointments/${id(input.appointmentId)}/reschedule`, json('PATCH', input)),
    cancelAppointment: input => clientFetch<Appointment>(`${basePath}/appointments/${id(input.appointmentId)}/cancel`, json('POST', input)),
    getDoctors: () => clientFetch<DoctorOption[]>(`${basePath}/doctors`),
    getPatients: () => clientFetch<PatientOption[]>(`${basePath}/patients`),
    getDoctorSchedule: (doctorId, date) => clientFetch<DoctorSchedule>(`${basePath}/doctors/${id(doctorId)}/schedule?date=${id(date)}`),
    getAvailableTimeSlots: (doctorId, date, excludeId) => clientFetch<TimeSlot[]>(`${basePath}/doctors/${id(doctorId)}/availability?${new URLSearchParams({ date, ...excludeId ? { excludeId } : {} })}`),
  };
}
