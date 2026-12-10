import type { AppointmentScope } from './contract';

/** Query keys. Everything user-specific starts with the scope so sign-out can clear it. */
export const queryKeys = {
  /** Hospital directory (chains and branches). */
  directory: ['directory'] as const,
  /** Public, no-PII data per branch. */
  public: {
    doctors: (branchId: string) => ['public', branchId, 'doctors'] as const,
  },
  patient: {
    all: ['patient'] as const,
    profile: ['patient', 'profile'] as const,
    appointments: ['patient', 'appointments'] as const,
    appointmentList: (scope: AppointmentScope) => ['patient', 'appointments', 'list', scope] as const,
    appointment: (id: string) => ['patient', 'appointments', 'detail', id] as const,
    doctors: ['patient', 'doctors'] as const,
    availability: (doctorId: string, from: string, to: string) => ['patient', 'availability', doctorId, from, to] as const,
    slots: (doctorId: string, date: string) => ['patient', 'slots', doctorId, date] as const,
    queue: ['patient', 'queue'] as const,
  },
  doctor: {
    all: ['doctor'] as const,
    profile: ['doctor', 'profile'] as const,
    appointments: ['doctor', 'appointments'] as const,
    appointmentList: (from: string, to: string, q: string) => ['doctor', 'appointments', 'list', from, to, q] as const,
    appointment: (id: string) => ['doctor', 'appointments', 'detail', id] as const,
    patientSummary: (patientId: string) => ['doctor', 'patient', patientId] as const,
    queue: ['doctor', 'queue'] as const,
    schedule: (from: string, to: string) => ['doctor', 'schedule', from, to] as const,
  },
};
