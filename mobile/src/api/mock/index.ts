/**
 * Mock adapter: implements the same contract as the real API using the in-memory db.
 * Scoping mirrors what the backend must do: every function resolves the caller from the token.
 */
import { addDays, compareDateTime, dateRange, addMinutesToTime } from '@/lib/datetime';
import { roundWaitMinutes } from '@/lib/format';
import type { Appointment, AppointmentStatus, PatientProfile } from '@/types';

import type { Api, AppointmentScope, AuthApi, PatientApi, PublicApi, QueueApi } from '../contract';
import { ApiError } from '../errors';

import { badRequest, branchTag, clone, conflict, currentUser, mockConfig, notFound, now, requirePatient, simulate, tokenFor } from './core';
import {
  DEMO_DOCTOR_ID,
  DEMO_EMAILS,
  DEMO_PATIENT_ID,
  doctorSlotTimes,
  getDb,
  nextSeq,
  queueNumberLabel,
  type MockAppointment,
  type MockDoctor,
} from './db';
import { doctorFeeCents } from './v3/db';
import { autoAdvance, orderedQueue, setAppointmentStatus } from './queueRules';
import { mockBills, mockFamily, mockHospital, mockNotifications, mockPharmacy, mockPrivacy, mockRecords, mockTracker } from './v3';

const CANCEL_CUTOFF_MINUTES = 120;
const BOOKING_WINDOW_DAYS = 14;

// ---------- shared rules ----------

function isActive(status: AppointmentStatus): boolean {
  return status === 'REQUESTED' || status === 'CONFIRMED' || status === 'CHECKED_IN' || status === 'IN_CONSULTATION';
}

function isChangeable(a: MockAppointment): boolean {
  if (a.status !== 'REQUESTED' && a.status !== 'CONFIRMED') return false;
  const n = now();
  const cutoff = { date: n.date, time: addMinutesToTime(n.time, CANCEL_CUTOFF_MINUTES) };
  // If the cutoff rolls past midnight, addMinutesToTime clamps to 23:59 (still blocks today).
  return compareDateTime({ date: a.date, time: a.time }, cutoff) > 0;
}

function slotTaken(doctorId: string, date: string, time: string, ignoreId?: string): boolean {
  return getDb().appointments.some(
    (a) => a.doctorId === doctorId && a.date === date && a.time === time && isActive(a.status) && a.id !== ignoreId,
  );
}

function slotInPast(date: string, time: string): boolean {
  const n = now();
  return compareDateTime({ date, time }, n) <= 0;
}

function validateSlot(doctor: MockDoctor, date: string, time: string, ignoreId?: string): void {
  const n = now();
  if (date < n.date || date > addDays(n.date, BOOKING_WINDOW_DAYS)) badRequest('Choose a date within the next 2 weeks.');
  if (!doctorSlotTimes(doctor, date).includes(time)) badRequest('The doctor is not available at that time.');
  if (slotInPast(date, time)) badRequest('That time has already passed.');
  if (slotTaken(doctor.id, date, time, ignoreId)) conflict('That time was just taken. Please choose another.', 'SLOT_TAKEN');
}

function toPatientAppointment(a: MockAppointment): Appointment {
  const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
  const changeable = isChangeable(a);
  return clone({
    id: a.id,
    doctor: { id: a.doctorId, fullName: doctor?.fullName ?? '', specialty: doctor?.specialty ?? '' },
    date: a.date,
    time: a.time,
    reason: a.reason,
    status: a.status,
    canCancel: changeable,
    canReschedule: changeable,
    history: a.history,
    createdAt: a.createdAt,
  });
}

// ---------- adapters ----------

const mockAuth: AuthApi = {
  async login(input) {
    await simulate();
    const user = getDb().users.find((u) => u.email.toLowerCase() === input.email.trim().toLowerCase());
    if (!user || (user.password !== null && user.password !== input.password) || !input.password) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid credentials');
    }
    return tokenFor(user);
  },

  async demoLogin() {
    await simulate();
    const user = getDb().users.find((u) => u.email === DEMO_EMAILS.patient);
    if (!user) throw new ApiError(500, 'SERVER', 'Demo user missing');
    return tokenFor(user);
  },

  async refresh(refreshToken) {
    await simulate();
    const parts = refreshToken.startsWith('mock-refresh.') ? refreshToken.split('.') : [];
    const userId = parts[2] === branchTag() ? (parts[1] ?? '') : '';
    const user = getDb().users.find((u) => u.id === userId);
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Invalid refresh token');
    const t = tokenFor(user);
    return { accessToken: t.accessToken, refreshToken: t.refreshToken };
  },

  async logout() {
    await simulate();
  },

  async me() {
    await simulate();
    const u = currentUser();
    return { id: u.id, role: u.role, fullName: u.fullName };
  },

  async claimVerify(input) {
    await simulate();
    const digits = (s: string) => s.replace(/\D/g, '').replace(/^94/, '0');
    const patient = getDb().patients.find(
      (p) =>
        p.patientNumber.toUpperCase() === input.patientNumber.trim().toUpperCase() &&
        p.dateOfBirth === input.dateOfBirth &&
        digits(p.phone) === digits(input.phone),
    );
    const alreadyClaimed = patient && getDb().users.some((u) => u.patientId === patient.id);
    if (!patient || alreadyClaimed) throw new ApiError(400, 'BAD_REQUEST', 'Verification failed');
  },

  async claimAccount(input) {
    await mockAuth.claimVerify(input);
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === input.email.toLowerCase())) {
      throw new ApiError(400, 'BAD_REQUEST', 'Verification failed');
    }
    const patient = db.patients.find((p) => p.patientNumber.toUpperCase() === input.patientNumber.trim().toUpperCase());
    if (!patient) throw new ApiError(400, 'BAD_REQUEST', 'Verification failed');
    patient.email = input.email;
    db.users.push({
      id: nextSeq('u-pat'),
      role: 'PATIENT',
      fullName: patient.fullName,
      email: input.email,
      password: input.password,
      patientId: patient.id,
    });
  },

  async forgotPassword() {
    await simulate();
  },

  async changePassword(currentPassword, newPassword) {
    await simulate();
    const user = currentUser();
    if (user.password !== null && user.password !== currentPassword) {
      throw new ApiError(400, 'BAD_REQUEST', 'Current password is incorrect.', 'WRONG_PASSWORD');
    }
    user.password = newPassword;
  },
};

const mockPatient: PatientApi = {
  async getProfile() {
    await simulate();
    const { patientId } = requirePatient();
    const p = getDb().patients.find((x) => x.id === patientId);
    if (!p) notFound();
    const profile: PatientProfile = {
      id: p.id,
      patientNumber: p.patientNumber,
      fullName: p.fullName,
      dateOfBirth: p.dateOfBirth,
      phone: p.phone,
      email: p.email,
      address: p.address,
    };
    return clone(profile);
  },

  async updateProfile(input) {
    await simulate();
    const { patientId } = requirePatient();
    const p = getDb().patients.find((x) => x.id === patientId);
    if (!p) notFound();
    p.phone = input.phone.trim();
    p.email = input.email.trim() || null;
    p.address = input.address.trim() || null;
    return mockPatient.getProfile();
  },

  async listAppointments(scope: AppointmentScope) {
    await simulate();
    autoAdvance();
    const { patientId } = requirePatient();
    const n = now();
    const mine = getDb().appointments.filter((a) => a.patientId === patientId);
    let list: MockAppointment[];
    if (scope === 'cancelled') list = mine.filter((a) => a.status === 'CANCELLED');
    else if (scope === 'upcoming') list = mine.filter((a) => isActive(a.status) && a.date >= n.date);
    else list = mine.filter((a) => a.status !== 'CANCELLED' && (!isActive(a.status) || a.date < n.date));
    list.sort(compareDateTime);
    if (scope !== 'upcoming') list.reverse();
    return list.map(toPatientAppointment);
  },

  async getAppointment(id) {
    await simulate();
    const { patientId } = requirePatient();
    const a = getDb().appointments.find((x) => x.id === id && x.patientId === patientId);
    if (!a) notFound();
    return toPatientAppointment(a);
  },

  async bookAppointment(input) {
    await simulate();
    const { patientId } = requirePatient();
    const doctor = getDb().doctors.find((d) => d.id === input.doctorId);
    if (!doctor) notFound();
    validateSlot(doctor, input.date, input.time);
    const duplicate = getDb().appointments.some(
      (a) => a.patientId === patientId && a.doctorId === doctor.id && a.date === input.date && isActive(a.status),
    );
    if (duplicate) conflict('You already have an appointment with this doctor on this day.', 'DUPLICATE_BOOKING');
    const at = mockConfig.now().toISOString();
    const appt: MockAppointment = {
      id: nextSeq('apt'),
      patientId,
      doctorId: doctor.id,
      date: input.date,
      time: input.time,
      reason: input.reason?.trim() || null,
      status: 'REQUESTED',
      history: [{ status: 'REQUESTED', at }],
      createdAt: at,
    };
    getDb().appointments.push(appt);
    return toPatientAppointment(appt);
  },

  async cancelAppointment(id) {
    await simulate();
    const { patientId } = requirePatient();
    const a = getDb().appointments.find((x) => x.id === id && x.patientId === patientId);
    if (!a) notFound();
    if (!isChangeable(a)) conflict('This appointment can no longer be cancelled in the app.', 'NOT_CANCELLABLE');
    setAppointmentStatus(a, 'CANCELLED');
    return toPatientAppointment(a);
  },

  async rescheduleAppointment(id, input) {
    await simulate();
    const { patientId } = requirePatient();
    const a = getDb().appointments.find((x) => x.id === id && x.patientId === patientId);
    if (!a) notFound();
    if (!isChangeable(a)) conflict('This appointment can no longer be rescheduled in the app.', 'NOT_RESCHEDULABLE');
    const doctor = getDb().doctors.find((d) => d.id === a.doctorId);
    if (!doctor) notFound();
    validateSlot(doctor, input.date, input.time, a.id);
    a.date = input.date;
    a.time = input.time;
    return toPatientAppointment(a);
  },

  async listDoctors() {
    await simulate();
    requirePatient();
    const n = now();
    return clone(
      getDb().doctors.map((d) => {
        const next = dateRange(n.date, addDays(n.date, BOOKING_WINDOW_DAYS)).find((date) =>
          doctorSlotTimes(d, date).some((time) => !slotTaken(d.id, date, time) && !slotInPast(date, time)),
        );
        return { id: d.id, fullName: d.fullName, specialty: d.specialty, doctorLetter: d.doctorLetter, nextAvailableDate: next ?? null };
      }),
    );
  },

  async getDoctorAvailability(doctorId, from, to) {
    await simulate();
    requirePatient();
    const doctor = getDb().doctors.find((d) => d.id === doctorId);
    if (!doctor) notFound();
    return dateRange(from, to).map((date) => ({
      date,
      freeCount: doctorSlotTimes(doctor, date).filter((time) => !slotTaken(doctorId, date, time) && !slotInPast(date, time)).length,
    }));
  },

  async getSlots(doctorId, date) {
    await simulate();
    requirePatient();
    const doctor = getDb().doctors.find((d) => d.id === doctorId);
    if (!doctor) notFound();
    // Free/taken only — never who holds a slot.
    return doctorSlotTimes(doctor, date).map((time) => ({
      time,
      available: !slotTaken(doctorId, date, time) && !slotInPast(date, time),
    }));
  },
};

const mockQueue: QueueApi = {
  async getMyQueue() {
    await simulate();
    const { patientId } = requirePatient();
    autoAdvance();
    const today = now().date;
    const db = getDb();
    const entry = db.queue.find((q) => {
      const appt = db.appointments.find((a) => a.id === q.appointmentId);
      return q.patientId === patientId && appt?.date === today && appt.status !== 'CANCELLED';
    });
    if (!entry) {
      // Booked today but not yet in the queue.
      const appt = db.appointments.find((a) => a.patientId === patientId && a.date === today && isActive(a.status));
      if (!appt) return null;
      const doctor = db.doctors.find((d) => d.id === appt.doctorId);
      return {
        appointmentId: appt.id,
        doctorName: doctor?.fullName ?? '',
        queueNumber: '—',
        status: 'NOT_CHECKED_IN',
        patientsAhead: 0,
        estimatedWaitMinutes: null,
        progress: null,
        updatedAt: mockConfig.now().toISOString(),
      };
    }
    const doctor = db.doctors.find((d) => d.id === entry.doctorId);
    if (!doctor) return null;
    const ordered = orderedQueue(doctor.id);
    const myIndex = ordered.findIndex((e) => e.id === entry.id);
    const ahead =
      entry.status === 'WAITING'
        ? ordered.slice(0, myIndex).filter((e) => e.status === 'WAITING' || e.status === 'CALLED').length
        : 0;
    const inRoom = ordered.some((e) => e.status === 'IN_CONSULTATION' || e.status === 'CALLED');
    const estimate =
      entry.status === 'WAITING'
        ? roundWaitMinutes(ahead * doctor.consultationMinutes + (inRoom ? doctor.consultationMinutes / 2 : 0))
        : null;
    const done = ordered.filter((e) => e.status === 'COMPLETED' || e.status === 'SKIPPED').length;
    return {
      appointmentId: entry.appointmentId,
      doctorName: doctor.fullName,
      queueNumber: queueNumberLabel(doctor.doctorLetter, entry.number),
      status: entry.status,
      patientsAhead: ahead,
      estimatedWaitMinutes: estimate,
      progress: ordered.length ? done / ordered.length : null,
      updatedAt: mockConfig.now().toISOString(),
    };
  },
};

// Public data needs no sign-in and comes from the given branch's own database.
const mockPublic: PublicApi = {
  async listDoctors(branch) {
    await simulate();
    return clone(getDb(branch.id).doctors.map((d) => ({ id: d.id, fullName: d.fullName, specialty: d.specialty, availableDays: [...d.workDays], feeCents: doctorFeeCents(d.id) })));
  },
};

export const mockApi: Api = {
  auth: mockAuth,
  patient: mockPatient,
  queue: mockQueue,
  public: mockPublic,
  hospital: mockHospital,
  records: mockRecords,
  pharmacy: mockPharmacy,
  bills: mockBills,
  notifications: mockNotifications,
  family: mockFamily,
  privacy: mockPrivacy,
  tracker: mockTracker,
};

export { mockConfig } from './core';
export { DEMO_EMAILS, DEMO_PATIENT_ID, DEMO_DOCTOR_ID };
