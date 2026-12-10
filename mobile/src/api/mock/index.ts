/**
 * Mock adapter: implements the same contract as the real API using the in-memory db.
 * Scoping mirrors what the backend must do: every function resolves the caller from the token.
 */
import { MOCK_FAIL_RATE } from '@/config';
import { addDays, compareDateTime, ageOn, dateRange, nowTimeColombo, todayColombo, addMinutesToTime } from '@/lib/datetime';
import { initials, roundWaitMinutes } from '@/lib/format';
import { selectedBranchId } from '@/session/branch';
import { sanitizeKeyPart, tokenStore } from '@/session/tokenStore';
import type {
  Appointment,
  AppointmentStatus,
  DoctorAppointment,
  DoctorAppointmentAction,
  DoctorQueue,
  LoginResult,
  MobileRole,
  PatientProfile,
  QueueAction,
  QueueEntry,
  QueueStatus,
} from '@/types';

import type { Api, AppointmentScope, AuthApi, DoctorApi, PatientApi, PublicApi, QueueApi } from '../contract';
import { ApiError } from '../errors';
import {
  DEMO_DOCTOR_ID,
  DEMO_EMAILS,
  DEMO_PATIENT_ID,
  doctorSlotTimes,
  getDb,
  nextSeq,
  queueDisplayName,
  queueNumberLabel,
  type MockAppointment,
  type MockDoctor,
  type MockQueueEntry,
  type MockUser,
} from './db';

export const mockConfig = {
  latencyMs: [250, 600] as [number, number],
  failRate: MOCK_FAIL_RATE,
  /** Patient demo: the demo doctor's queue moves one step every this many ms. 0 disables. */
  autoAdvanceMs: 20_000,
  now: (): Date => new Date(),
};

const CANCEL_CUTOFF_MINUTES = 120;
const BOOKING_WINDOW_DAYS = 14;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

async function simulate(): Promise<void> {
  const [min, max] = mockConfig.latencyMs;
  const ms = min + Math.random() * Math.max(0, max - min);
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
  if (mockConfig.failRate > 0 && Math.random() < mockConfig.failRate) {
    throw new ApiError(503, 'SERVER', 'Simulated server error');
  }
}

function conflict(message: string, reason: string): never {
  throw new ApiError(409, 'CONFLICT', message, reason);
}

function notFound(): never {
  throw new ApiError(404, 'NOT_FOUND', 'Not found');
}

function badRequest(message: string): never {
  throw new ApiError(400, 'BAD_REQUEST', message);
}

// ---------- caller resolution (server-side scoping) ----------

/** Branch tag inside mock tokens: a token issued by one branch is rejected by every other branch. */
function branchTag(): string {
  return sanitizeKeyPart(selectedBranchId()).replace(/\./g, '_');
}

function tokenFor(user: MockUser): LoginResult {
  return {
    accessToken: `mock-access.${user.id}.${Date.now()}.${branchTag()}`,
    refreshToken: `mock-refresh.${user.id}.${branchTag()}`,
    user: { id: user.id, role: user.role, fullName: user.fullName },
  };
}

function currentUser(): MockUser {
  const token = tokenStore.getAccessToken();
  const parts = token?.startsWith('mock-access.') ? token.split('.') : [];
  const userId = parts[3] === branchTag() ? parts[1] : undefined;
  const user = getDb().users.find((u) => u.id === userId);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Not signed in');
  return user;
}

function requirePatient(): { user: MockUser; patientId: string } {
  const user = currentUser();
  if (user.role !== 'PATIENT' || !user.patientId) throw new ApiError(403, 'FORBIDDEN', 'Patients only');
  return { user, patientId: user.patientId };
}

function requireDoctor(): MockDoctor {
  const user = currentUser();
  const doctor = getDb().doctors.find((d) => d.id === user.doctorId);
  if (user.role !== 'DOCTOR' || !doctor) throw new ApiError(403, 'FORBIDDEN', 'Doctors only');
  return doctor;
}

// ---------- shared rules ----------

function now(): { date: string; time: string } {
  const n = mockConfig.now();
  return { date: todayColombo(n), time: nowTimeColombo(n) };
}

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

function doctorActions(a: MockAppointment): DoctorAppointmentAction[] {
  const actions: DoctorAppointmentAction[] = [];
  if (a.status === 'CHECKED_IN' || a.status === 'IN_CONSULTATION') actions.push('MARK_COMPLETED');
  if ((a.status === 'REQUESTED' || a.status === 'CONFIRMED' || a.status === 'CHECKED_IN') && a.date <= now().date) {
    actions.push('MARK_NO_SHOW');
  }
  return actions;
}

function toDoctorAppointment(a: MockAppointment): DoctorAppointment {
  const patient = getDb().patients.find((p) => p.id === a.patientId);
  return clone({
    id: a.id,
    date: a.date,
    time: a.time,
    reason: a.reason,
    status: a.status,
    patient: { id: a.patientId, fullName: patient?.fullName ?? '' },
    allowedActions: doctorActions(a),
  });
}

function setAppointmentStatus(a: MockAppointment, status: AppointmentStatus): void {
  a.status = status;
  a.history.push({ status, at: mockConfig.now().toISOString() });
}

// ---------- queue rules ----------

const PRIORITY_RANK = { URGENT: 0, PREGNANT: 1, SENIOR: 1, NORMAL: 1 } as const;

/** Queue order: current first, then WAITING (urgent first, then by number), then the rest. */
function orderedQueue(doctorId: string): MockQueueEntry[] {
  const today = now().date;
  const rank = (s: QueueStatus) =>
    s === 'IN_CONSULTATION' ? 0 : s === 'CALLED' ? 1 : s === 'WAITING' ? 2 : s === 'NOT_CHECKED_IN' ? 3 : 4;
  return getDb()
    .queue.filter((q) => q.doctorId === doctorId && getDb().appointments.find((a) => a.id === q.appointmentId)?.date === today)
    .sort((a, b) => {
      const r = rank(a.status) - rank(b.status);
      if (r !== 0) return r;
      if (a.status === 'WAITING') {
        const p = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (p !== 0) return p;
      }
      return a.number - b.number;
    });
}

function queueActions(q: MockQueueEntry): QueueAction[] {
  if (q.status === 'CALLED') return ['START', 'SKIP'];
  if (q.status === 'IN_CONSULTATION') return ['COMPLETE'];
  return [];
}

function toQueueEntry(q: MockQueueEntry, doctor: MockDoctor): QueueEntry {
  const patient = getDb().patients.find((p) => p.id === q.patientId);
  return {
    id: q.id,
    queueNumber: queueNumberLabel(doctor.doctorLetter, q.number),
    patientDisplayName: queueDisplayName(patient?.fullName ?? ''),
    priority: q.priority,
    status: q.status,
    checkedInAt: q.checkedInAt,
    allowedActions: queueActions(q),
  };
}

function buildDoctorQueue(doctor: MockDoctor): DoctorQueue {
  const entries = orderedQueue(doctor.id);
  const current = entries.find((e) => e.status === 'CALLED' || e.status === 'IN_CONSULTATION') ?? null;
  const waiting = entries.filter((e) => e.status === 'WAITING').length;
  const durations = entries
    .filter((e) => e.startedAt && e.completedAt)
    .map((e) => (Date.parse(e.completedAt ?? '') - Date.parse(e.startedAt ?? '')) / 60_000)
    .filter((m) => m > 0);
  const avg = durations.length ? Math.round(durations.reduce((s, m) => s + m, 0) / durations.length) : null;
  return clone({
    date: now().date,
    entries: entries.map((e) => toQueueEntry(e, doctor)),
    current: current ? toQueueEntry(current, doctor) : null,
    canCallNext: !current && waiting > 0,
    callNextBlockedReason: current ? 'IN_CONSULTATION' : waiting === 0 ? 'NONE_WAITING' : null,
    avgConsultMinutes: avg,
    updatedAt: mockConfig.now().toISOString(),
  });
}

function syncAppointmentFromQueue(q: MockQueueEntry): void {
  const appt = getDb().appointments.find((a) => a.id === q.appointmentId);
  if (!appt) return;
  const map: Partial<Record<QueueStatus, AppointmentStatus>> = {
    WAITING: 'CHECKED_IN',
    IN_CONSULTATION: 'IN_CONSULTATION',
    COMPLETED: 'COMPLETED',
    SKIPPED: 'NO_SHOW',
  };
  const next = map[q.status];
  if (next && appt.status !== next) setAppointmentStatus(appt, next);
}

function callNextFor(doctor: MockDoctor): void {
  const entries = orderedQueue(doctor.id);
  if (entries.some((e) => e.status === 'CALLED' || e.status === 'IN_CONSULTATION')) {
    conflict('A patient is already called or in consultation.', 'ALREADY_IN_CONSULTATION');
  }
  const next = entries.find((e) => e.status === 'WAITING');
  if (!next) conflict('No patients are waiting.', 'NONE_WAITING');
  next.status = 'CALLED';
  next.calledAt = mockConfig.now().toISOString();
}

function applyQueueAction(entry: MockQueueEntry, action: QueueAction): void {
  if (!queueActions(entry).includes(action)) {
    conflict('The queue changed on another device.', 'QUEUE_CHANGED');
  }
  const at = mockConfig.now().toISOString();
  if (action === 'START') {
    entry.status = 'IN_CONSULTATION';
    entry.startedAt = at;
  } else if (action === 'COMPLETE') {
    entry.status = 'COMPLETED';
    entry.completedAt = at;
  } else {
    entry.status = 'SKIPPED';
  }
  syncAppointmentFromQueue(entry);
}

/** Demo only: moves the demo doctor's queue forward over time so the patient sees it live. */
function autoAdvance(): void {
  const db = getDb();
  if (mockConfig.autoAdvanceMs <= 0) return;
  const doctor = db.doctors.find((d) => d.id === DEMO_DOCTOR_ID);
  if (!doctor) return;
  const t = mockConfig.now().getTime();
  let steps = Math.floor((t - db.lastAutoAdvance) / mockConfig.autoAdvanceMs);
  if (steps <= 0) return;
  db.lastAutoAdvance += steps * mockConfig.autoAdvanceMs;
  steps = Math.min(steps, 6);
  for (let i = 0; i < steps; i += 1) {
    const entries = orderedQueue(doctor.id);
    const current = entries.find((e) => e.status === 'CALLED' || e.status === 'IN_CONSULTATION');
    if (current?.status === 'IN_CONSULTATION') applyQueueAction(current, 'COMPLETE');
    else if (current?.status === 'CALLED') applyQueueAction(current, 'START');
    else if (entries.some((e) => e.status === 'WAITING')) callNextFor(doctor);
  }
}

// ---------- adapters ----------

const mockAuth: AuthApi = {
  async login(_mode: MobileRole, input) {
    await simulate();
    const user = getDb().users.find((u) => u.email.toLowerCase() === input.email.trim().toLowerCase());
    if (!user || (user.password !== null && user.password !== input.password) || !input.password) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid credentials');
    }
    return tokenFor(user);
  },

  async demoLogin(role) {
    await simulate();
    const email = role === 'PATIENT' ? DEMO_EMAILS.patient : DEMO_EMAILS.doctor;
    const user = getDb().users.find((u) => u.email === email);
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

const mockDoctor: DoctorApi = {
  async getProfile() {
    await simulate();
    const d = requireDoctor();
    return clone({
      id: d.id,
      fullName: d.fullName,
      specialty: d.specialty,
      doctorLetter: d.doctorLetter,
      registrationNumber: null,
      email: d.email,
      phone: d.phone,
      consultationMinutes: d.consultationMinutes,
    });
  },

  async listAppointments({ from, to, q }) {
    await simulate();
    const d = requireDoctor();
    const needle = q?.trim().toLowerCase() ?? '';
    return getDb()
      .appointments.filter((a) => a.doctorId === d.id && a.date >= from && a.date <= to)
      .filter((a) => {
        if (!needle) return true;
        const p = getDb().patients.find((x) => x.id === a.patientId);
        return p?.fullName.toLowerCase().includes(needle) ?? false;
      })
      .sort(compareDateTime)
      .map(toDoctorAppointment);
  },

  async getAppointment(id) {
    await simulate();
    const d = requireDoctor();
    const a = getDb().appointments.find((x) => x.id === id && x.doctorId === d.id);
    if (!a) notFound();
    return toDoctorAppointment(a);
  },

  async getPatientSummary(patientId) {
    await simulate();
    const d = requireDoctor();
    // Only patients booked with this doctor.
    const booked = getDb().appointments.some((a) => a.patientId === patientId && a.doctorId === d.id);
    const p = getDb().patients.find((x) => x.id === patientId);
    if (!booked || !p) notFound();
    return clone({
      id: p.id,
      fullName: p.fullName,
      age: ageOn(p.dateOfBirth, now().date),
      gender: p.gender,
      phone: p.phone,
      allergies: p.allergies,
      notes: null,
    });
  },

  async updateAppointmentStatus(id, action) {
    await simulate();
    const d = requireDoctor();
    const a = getDb().appointments.find((x) => x.id === id && x.doctorId === d.id);
    if (!a) notFound();
    if (!doctorActions(a).includes(action)) conflict('This appointment was changed. Showing the latest.', 'STATUS_CHANGED');
    const status: AppointmentStatus = action === 'MARK_COMPLETED' ? 'COMPLETED' : 'NO_SHOW';
    setAppointmentStatus(a, status);
    const entry = getDb().queue.find((q) => q.appointmentId === a.id);
    if (entry) {
      entry.status = status === 'COMPLETED' ? 'COMPLETED' : 'SKIPPED';
      if (status === 'COMPLETED') entry.completedAt = mockConfig.now().toISOString();
    }
    return toDoctorAppointment(a);
  },

  async getSchedule(from, to) {
    await simulate();
    const d = requireDoctor();
    const days = dateRange(from, to).map((date) => {
      const onLeave = d.leaveDates.includes(date);
      const times = doctorSlotTimes(d, date);
      const slots = times.map((time) => {
        const appt = getDb().appointments.find(
          (a) => a.doctorId === d.id && a.date === date && a.time === time && a.status !== 'CANCELLED',
        );
        const patient = appt ? getDb().patients.find((p) => p.id === appt.patientId) : undefined;
        return { time, booked: Boolean(appt), patientInitials: patient ? initials(patient.fullName) : null };
      });
      const bookedCount = slots.filter((s) => s.booked).length;
      return {
        date,
        available: times.length > 0,
        note: onLeave ? 'On leave' : null,
        blocks: times.length ? d.blocks : [],
        bookedCount,
        freeCount: slots.length - bookedCount,
        slots,
      };
    });
    return clone({ days });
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

  async getDoctorQueue() {
    await simulate();
    return buildDoctorQueue(requireDoctor());
  },

  async callNext() {
    await simulate();
    const d = requireDoctor();
    callNextFor(d);
    return buildDoctorQueue(d);
  },

  async updateQueueEntry(entryId, action) {
    await simulate();
    const d = requireDoctor();
    const entry = getDb().queue.find((q) => q.id === entryId && q.doctorId === d.id);
    if (!entry) notFound();
    applyQueueAction(entry, action);
    return buildDoctorQueue(d);
  },
};

// Public data needs no sign-in and comes from the given branch's own database.
const mockPublic: PublicApi = {
  async listDoctors(branch) {
    await simulate();
    return clone(getDb(branch.id).doctors.map((d) => ({ id: d.id, fullName: d.fullName, specialty: d.specialty, availableDays: [...d.workDays] })));
  },
};

export const mockApi: Api = { auth: mockAuth, patient: mockPatient, doctor: mockDoctor, queue: mockQueue, public: mockPublic };

export { DEMO_EMAILS, DEMO_PATIENT_ID, DEMO_DOCTOR_ID };
