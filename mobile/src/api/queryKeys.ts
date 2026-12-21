import type { BillStatus, ReadingType } from '@/types';

import type { AppointmentScope } from './contract';

/**
 * Query keys. Every branch-specific key carries the branch id (each branch is its own system), so data
 * of one hospital is never shown for another. User data starts with its scope so sign-out can clear it.
 */
const area = <A extends string>(branchId: string, name: A) => ['patient', branchId, name] as const;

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
  /**
   * The areas below also start with ['patient', branchId], so sign-out and a change of hospital clear them.
   * `all` of an area is the prefix for refreshing everything in it.
   */
  hospital: {
    all: (branchId: string) => area(branchId, 'hospital'),
    info: (branchId: string) => [...area(branchId, 'hospital'), 'info'] as const,
    doctorToday: (branchId: string, doctorId: string) => [...area(branchId, 'hospital'), 'doctorToday', doctorId] as const,
    favourites: (branchId: string) => [...area(branchId, 'hospital'), 'favourites'] as const,
    pass: (branchId: string, appointmentId: string) => [...area(branchId, 'hospital'), 'pass', appointmentId] as const,
  },
  records: {
    all: (branchId: string) => area(branchId, 'records'),
    summary: (branchId: string) => [...area(branchId, 'records'), 'summary'] as const,
    visits: (branchId: string) => [...area(branchId, 'records'), 'visits', 'list'] as const,
    latestVisit: (branchId: string) => [...area(branchId, 'records'), 'visits', 'latest'] as const,
    visit: (branchId: string, id: string) => [...area(branchId, 'records'), 'visits', 'detail', id] as const,
    prescriptions: (branchId: string) => [...area(branchId, 'records'), 'prescriptions', 'list'] as const,
    latestPrescription: (branchId: string) => [...area(branchId, 'records'), 'prescriptions', 'latest'] as const,
    prescription: (branchId: string, id: string) => [...area(branchId, 'records'), 'prescriptions', 'detail', id] as const,
    labs: (branchId: string) => [...area(branchId, 'records'), 'labs', 'list'] as const,
    latestLab: (branchId: string) => [...area(branchId, 'records'), 'labs', 'latest'] as const,
    lab: (branchId: string, id: string) => [...area(branchId, 'records'), 'labs', 'detail', id] as const,
    labTrend: (branchId: string, testCode: string, unit: string) => [...area(branchId, 'records'), 'labs', 'trend', testCode, unit] as const,
  },
  pharmacy: {
    all: (branchId: string) => area(branchId, 'pharmacy'),
    orders: (branchId: string) => [...area(branchId, 'pharmacy'), 'list'] as const,
    order: (branchId: string, id: string) => [...area(branchId, 'pharmacy'), 'detail', id] as const,
  },
  bills: {
    all: (branchId: string) => area(branchId, 'bills'),
    list: (branchId: string, status: BillStatus | null) => [...area(branchId, 'bills'), 'list', status] as const,
    bill: (branchId: string, id: string) => [...area(branchId, 'bills'), 'detail', id] as const,
  },
  notifications: {
    all: (branchId: string) => area(branchId, 'notifications'),
    list: (branchId: string) => [...area(branchId, 'notifications'), 'list'] as const,
    unread: (branchId: string) => [...area(branchId, 'notifications'), 'unread'] as const,
  },
  family: {
    all: (branchId: string) => area(branchId, 'family'),
    links: (branchId: string) => [...area(branchId, 'family'), 'links'] as const,
  },
  privacy: {
    all: (branchId: string) => area(branchId, 'privacy'),
    consent: (branchId: string) => [...area(branchId, 'privacy'), 'consent'] as const,
    sessions: (branchId: string) => [...area(branchId, 'privacy'), 'sessions'] as const,
    accessLog: (branchId: string) => [...area(branchId, 'privacy'), 'accessLog'] as const,
    requests: (branchId: string) => [...area(branchId, 'privacy'), 'requests'] as const,
  },
  tracker: {
    all: (branchId: string) => area(branchId, 'tracker'),
    latest: (branchId: string) => [...area(branchId, 'tracker'), 'latest'] as const,
    list: (branchId: string, type: ReadingType | null) => [...area(branchId, 'tracker'), 'list', type] as const,
  },
};
