import type { AppointmentScope } from './contract';

/**
 * Query keys. Every branch-specific key carries the branch id (each branch is its own system), so data
 * of one hospital is never shown for another. User data starts with its scope so sign-out can clear it.
 */
export const queryKeys = {
  /** Hospital directory (chains and branches): the only key that is not per branch. */
  directory: ['directory'] as const,
  /** Public, no-PII data per branch. */
  public: {
    doctors: (branchId: string) => ['public', branchId, 'doctors'] as const,
  },
  patient: {
    all: ['patient'] as const,
    branch: (branchId: string) => ['patient', branchId] as const,
    profile: (branchId: string) => ['patient', branchId, 'profile'] as const,
    appointments: (branchId: string) => ['patient', branchId, 'appointments'] as const,
    appointmentList: (branchId: string, scope: AppointmentScope) => ['patient', branchId, 'appointments', 'list', scope] as const,
    appointment: (branchId: string, id: string) => ['patient', branchId, 'appointments', 'detail', id] as const,
    doctors: (branchId: string) => ['patient', branchId, 'doctors'] as const,
    availabilityAll: (branchId: string) => ['patient', branchId, 'availability'] as const,
    availability: (branchId: string, doctorId: string, from: string, to: string) =>
      ['patient', branchId, 'availability', doctorId, from, to] as const,
    slotsAll: (branchId: string) => ['patient', branchId, 'slots'] as const,
    slots: (branchId: string, doctorId: string, date: string) => ['patient', branchId, 'slots', doctorId, date] as const,
    queue: (branchId: string) => ['patient', branchId, 'queue'] as const,
  },
  doctor: {
    all: ['doctor'] as const,
    branch: (branchId: string) => ['doctor', branchId] as const,
    profile: (branchId: string) => ['doctor', branchId, 'profile'] as const,
    appointments: (branchId: string) => ['doctor', branchId, 'appointments'] as const,
    appointmentList: (branchId: string, from: string, to: string, q: string) =>
      ['doctor', branchId, 'appointments', 'list', from, to, q] as const,
    appointment: (branchId: string, id: string) => ['doctor', branchId, 'appointments', 'detail', id] as const,
    patientSummary: (branchId: string, patientId: string) => ['doctor', branchId, 'patient', patientId] as const,
    queue: (branchId: string) => ['doctor', branchId, 'queue'] as const,
    schedule: (branchId: string, from: string, to: string) => ['doctor', branchId, 'schedule', from, to] as const,
  },
};
