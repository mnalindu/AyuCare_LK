/**
 * In-memory demo database. Synthetic data only: names are common Sri Lankan names chosen at random,
 * phone numbers use the fictional `070 000 XXXX` range. Everything is relative to "today" in Colombo.
 * State resets when the app restarts. Never used in production builds.
 */
import {
  addDays,
  addMinutesToTime,
  compareDateTime,
  dateRange,
  dayOfWeek,
  nowTimeColombo,
  todayColombo,
} from '@/lib/datetime';
import { firstName, lastName } from '@/lib/format';
import { NO_BRANCH_ID, selectedBranchId } from '@/session/branch';
import type { AppointmentStatus, QueuePriority, QueueStatus, StatusEvent } from '@/types';

export type MockDoctor = {
  id: string;
  userId: string;
  fullName: string;
  specialty: string;
  doctorLetter: string;
  consultationMinutes: number;
  email: string;
  phone: string;
  /** 0 = Sunday … 6 = Saturday */
  workDays: number[];
  blocks: { start: string; end: string }[];
  leaveDates: string[];
};

export type MockPatient = {
  id: string;
  patientNumber: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male';
  phone: string;
  email: string | null;
  address: string | null;
  allergies: string | null;
};

export type MockAppointment = {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  reason: string | null;
  status: AppointmentStatus;
  history: StatusEvent[];
  createdAt: string;
};

export type MockQueueEntry = {
  id: string;
  appointmentId: string;
  doctorId: string;
  patientId: string;
  number: number;
  priority: QueuePriority;
  status: QueueStatus;
  checkedInAt: string | null;
  calledAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
};

export type MockUser = {
  id: string;
  role: string;
  fullName: string;
  email: string;
  /** Only for accounts created by the claim flow (in memory). Demo accounts accept any password. */
  password: string | null;
  patientId?: string;
  doctorId?: string;
};

export type MockDb = {
  today: string;
  doctors: MockDoctor[];
  patients: MockPatient[];
  appointments: MockAppointment[];
  queue: MockQueueEntry[];
  users: MockUser[];
  seq: number;
  lastAutoAdvance: number;
};

export const DEMO_PATIENT_ID = 'pat-1';
export const DEMO_DOCTOR_ID = 'doc-1';
export const DEMO_EMAILS = {
  patient: 'nimali.demo@example.com',
  doctor: 'anjali.demo@example.com',
  staff: 'reception.demo@example.com',
} as const;

/** Deterministic PRNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const PATIENT_NAMES = [
  'Nimali Senanayake',
  'Kasun Perera',
  'Tharindu Silva',
  'Dilshan Fernando',
  'Sachini Jayawardena',
  'Mohamed Rizwan',
  'Priya Rajendran',
  'Chathura Bandara',
  'Ishara Wickramasinghe',
  'Nuwan Herath',
  'Fathima Nazeer',
  'Kavindi Ranasinghe',
  'Lahiru Gunasekara',
  'Ayesha Hameed',
  'Ramesh Kanagaratnam',
  'Sanduni Dissanayake',
  'Pradeep Karunaratne',
  'Hiruni Abeysekera',
  'Vishnu Sivakumar',
  'Malsha Rathnayake',
  'Gayan Liyanage',
  'Shalini Thambiah',
  'Asanka Pathirana',
  'Anoma Weerasinghe',
] as const;

const FEMALE = new Set([
  'Nimali',
  'Sachini',
  'Priya',
  'Ishara',
  'Fathima',
  'Kavindi',
  'Ayesha',
  'Sanduni',
  'Hiruni',
  'Malsha',
  'Shalini',
  'Anoma',
]);

const REASONS = [
  'Follow-up visit',
  'Fever and cough',
  'Blood pressure review',
  'Skin rash',
  'Headache for three days',
  'Annual check-up',
  'Ear pain',
  'Lab report review',
  null,
  null,
] as const;

const MORNING = { start: '08:00', end: '12:00' };
const AFTERNOON = { start: '14:00', end: '16:30' };

function pad(n: number, width: number): string {
  return String(n).padStart(width, '0');
}

/** Extra synthetic doctor names so each branch's demo database has its own roster. */
const DOCTOR_NAMES = [
  'Anjali Perera',
  'Ruwan Jayasinghe',
  'Fathima Rizwan',
  'Suresh Kumar',
  'Dilani Fernando',
  'Chaminda Wijesekara',
  'Nadeeka Gunawardena',
  'Harsha Kodikara',
  'Kumudini Alwis',
  'Rajiv Navaratnam',
  'Sharmila Ismail',
  'Upul Senaratne',
  'Thilini Ekanayake',
  'Mahesh Rodrigo',
] as const;

/** Deterministic Fisher-Yates shuffle. */
function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

function buildDoctors(today: string, rosterRng: (() => number) | null): MockDoctor[] {
  const base: Omit<MockDoctor, 'leaveDates'>[] = [
    {
      id: 'doc-1',
      userId: 'u-doc-1',
      fullName: 'Anjali Perera',
      specialty: 'General Medicine',
      doctorLetter: 'A',
      consultationMinutes: 15,
      email: DEMO_EMAILS.doctor,
      phone: '070 000 0901',
      // Demo doctor works every day so the queue demo always has data.
      workDays: [0, 1, 2, 3, 4, 5, 6],
      blocks: [MORNING, AFTERNOON],
    },
    {
      id: 'doc-2',
      userId: 'u-doc-2',
      fullName: 'Ruwan Jayasinghe',
      specialty: 'Cardiology',
      doctorLetter: 'B',
      consultationMinutes: 20,
      email: 'doctor.b@example.com',
      phone: '070 000 0902',
      workDays: [1, 3, 5],
      blocks: [MORNING],
    },
    {
      id: 'doc-3',
      userId: 'u-doc-3',
      fullName: 'Fathima Rizwan',
      specialty: 'Paediatrics',
      doctorLetter: 'C',
      consultationMinutes: 15,
      email: 'doctor.c@example.com',
      phone: '070 000 0903',
      workDays: [1, 2, 3, 4, 5, 6],
      blocks: [MORNING, AFTERNOON],
    },
    {
      id: 'doc-4',
      userId: 'u-doc-4',
      fullName: 'Suresh Kumar',
      specialty: 'Dermatology',
      doctorLetter: 'D',
      consultationMinutes: 20,
      email: 'doctor.d@example.com',
      phone: '070 000 0904',
      workDays: [2, 4, 6],
      blocks: [AFTERNOON],
    },
    {
      id: 'doc-5',
      userId: 'u-doc-5',
      fullName: 'Dilani Fernando',
      specialty: 'Obstetrics and Gynaecology',
      doctorLetter: 'E',
      consultationMinutes: 20,
      email: 'doctor.e@example.com',
      phone: '070 000 0905',
      workDays: [1, 2, 4, 5],
      blocks: [MORNING],
    },
    {
      id: 'doc-6',
      userId: 'u-doc-6',
      fullName: 'Chaminda Wijesekara',
      specialty: 'ENT',
      doctorLetter: 'F',
      consultationMinutes: 15,
      email: 'doctor.f@example.com',
      phone: '070 000 0906',
      workDays: [1, 3, 5, 6],
      blocks: [MORNING, AFTERNOON],
    },
  ];
  // Per-branch rosters: same ids, slots and specialties layout, different synthetic names.
  const names = rosterRng ? shuffled(DOCTOR_NAMES, rosterRng) : null;
  return base.map((d, i) => ({
    ...d,
    fullName: names?.[i] ?? d.fullName,
    // Demo doctor has a leave day next week so the schedule shows "Not available".
    leaveDates: d.id === 'doc-1' ? [addDays(today, 5)] : d.id === 'doc-3' ? [addDays(today, 2)] : [],
  }));
}

function buildPatients(rng: () => number, rosterRng: (() => number) | null): MockPatient[] {
  // The demo patient (first) stays; other patients are reordered per branch.
  const [demo, ...others] = PATIENT_NAMES;
  const names = rosterRng ? [demo, ...shuffled(others, rosterRng)] : [...PATIENT_NAMES];
  return names.map((fullName, i) => {
    const year = 1950 + Math.floor(rng() * 65);
    const month = 1 + Math.floor(rng() * 12);
    const day = 1 + Math.floor(rng() * 28);
    return {
      id: `pat-${i + 1}`,
      patientNumber: `PT-${pad(10230 + i, 6)}`,
      fullName,
      dateOfBirth: i === 0 ? '1988-04-17' : `${year}-${pad(month, 2)}-${pad(day, 2)}`,
      gender: FEMALE.has(firstName(fullName)) ? 'Female' : 'Male',
      phone: `070 000 ${pad(i + 1, 4)}`,
      email: i === 0 ? DEMO_EMAILS.patient : null,
      address: i === 0 ? '12 Example Lane, Colombo 05' : null,
      allergies: i % 5 === 0 ? 'Penicillin' : null,
    };
  });
}

/** Slot start times for a doctor on a date (empty when not working or on leave). */
export function doctorSlotTimes(doctor: MockDoctor, date: string): string[] {
  if (!doctor.workDays.includes(dayOfWeek(date)) || doctor.leaveDates.includes(date)) return [];
  const times: string[] = [];
  for (const block of doctor.blocks) {
    let t = block.start;
    while (t < block.end) {
      times.push(t);
      const next = addMinutesToTime(t, doctor.consultationMinutes);
      if (next <= t) break;
      t = next;
    }
  }
  return times;
}

function isoAt(date: string, time: string): string {
  return `${date}T${time}:00+05:30`;
}

/** ISO timestamp `minutes` before now. */
export function minutesAgo(minutes: number, now: Date = new Date()): string {
  return new Date(now.getTime() - minutes * 60_000).toISOString();
}

function historyFor(status: AppointmentStatus, date: string, time: string): StatusEvent[] {
  const created = isoAt(addDays(date, -3), '10:00');
  const events: StatusEvent[] = [{ status: 'REQUESTED', at: created }];
  if (status === 'REQUESTED') return events;
  if (status === 'CANCELLED') return [...events, { status: 'CANCELLED', at: isoAt(addDays(date, -1), '09:00') }];
  events.push({ status: 'CONFIRMED', at: isoAt(addDays(date, -2), '11:30') });
  if (status === 'CONFIRMED') return events;
  if (status === 'NO_SHOW') return [...events, { status: 'NO_SHOW', at: isoAt(date, addMinutesToTime(time, 30)) }];
  events.push({ status: 'CHECKED_IN', at: isoAt(date, addMinutesToTime(time, -20)) });
  if (status === 'CHECKED_IN') return events;
  events.push({ status: 'IN_CONSULTATION', at: isoAt(date, time) });
  if (status === 'IN_CONSULTATION') return events;
  return [...events, { status: 'COMPLETED', at: isoAt(date, addMinutesToTime(time, 15)) }];
}

function nextWorkingDate(doctor: MockDoctor, from: string): string {
  for (let i = 0; i < 14; i += 1) {
    const date = addDays(from, i);
    if (doctorSlotTimes(doctor, date).length) return date;
  }
  return from;
}

/** Seed of the default database (no branch selected; used by the tests). */
export const DEFAULT_SEED = 20261210;

/** 32-bit FNV-1a hash: the seed of a branch's demo database. */
export function hashSeed(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Builds a fresh database. `now` is injectable for tests.
 * `perBranchRoster` reshuffles doctor and patient names (branch databases); the default keeps the fixed roster.
 */
export function createMockDb(now: Date = new Date(), seed = DEFAULT_SEED, perBranchRoster = false): MockDb {
  const rng = createRng(seed);
  const rosterRng = perBranchRoster ? createRng(seed ^ 0x5bd1e995) : null;
  const today = todayColombo(now);
  const doctors = buildDoctors(today, rosterRng);
  const patients = buildPatients(rng, rosterRng);
  const appointments: MockAppointment[] = [];
  const queue: MockQueueEntry[] = [];
  let seq = 1;
  const nextId = (prefix: string) => `${prefix}-${seq++}`;

  const add = (a: Omit<MockAppointment, 'id' | 'history' | 'createdAt'>): MockAppointment => {
    const appt: MockAppointment = {
      ...a,
      id: nextId('apt'),
      history: historyFor(a.status, a.date, a.time),
      createdAt: isoAt(addDays(a.date, -3), '10:00'),
    };
    appointments.push(appt);
    return appt;
  };

  // Background bookings by other (synthetic) patients, -7..+14 days.
  for (const date of dateRange(addDays(today, -7), addDays(today, 14))) {
    const offset = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
    for (const doctor of doctors) {
      if (doctor.id === DEMO_DOCTOR_ID && date === today) continue; // built explicitly below
      const occupancy = offset < 0 ? 0.55 : offset === 0 ? 0.6 : Math.max(0.15, 0.5 - offset * 0.025);
      for (const time of doctorSlotTimes(doctor, date)) {
        if (rng() > occupancy) continue;
        const patient = patients[1 + Math.floor(rng() * (patients.length - 1))];
        if (!patient) continue;
        const r = rng();
        let status: AppointmentStatus;
        if (offset < 0) status = r < 0.8 ? 'COMPLETED' : r < 0.9 ? 'NO_SHOW' : 'CANCELLED';
        else if (offset === 0) status = 'CONFIRMED';
        else status = r < 0.6 ? 'CONFIRMED' : r < 0.92 ? 'REQUESTED' : 'CANCELLED';
        add({
          patientId: patient.id,
          doctorId: doctor.id,
          date,
          time,
          reason: REASONS[Math.floor(rng() * REASONS.length)] ?? null,
          status,
        });
      }
    }
  }

  // Demo doctor's day: a realistic queue in progress.
  const demoDoctor = doctors[0];
  if (demoDoctor) {
    const times = doctorSlotTimes(demoDoctor, today);
    const plan: { patientIdx: number; q: QueueStatus; priority: QueuePriority }[] = [
      { patientIdx: 1, q: 'COMPLETED', priority: 'NORMAL' },
      { patientIdx: 2, q: 'COMPLETED', priority: 'SENIOR' },
      { patientIdx: 3, q: 'COMPLETED', priority: 'NORMAL' },
      { patientIdx: 4, q: 'WAITING', priority: 'NORMAL' },
      { patientIdx: 5, q: 'WAITING', priority: 'PREGNANT' },
      { patientIdx: 0, q: 'WAITING', priority: 'NORMAL' },
      { patientIdx: 6, q: 'WAITING', priority: 'SENIOR' },
      { patientIdx: 7, q: 'NOT_CHECKED_IN', priority: 'NORMAL' },
      { patientIdx: 8, q: 'NOT_CHECKED_IN', priority: 'NORMAL' },
      { patientIdx: 9, q: 'NOT_CHECKED_IN', priority: 'NORMAL' },
    ];
    plan.forEach((p, i) => {
      const time = times[i];
      const patient = patients[p.patientIdx];
      if (!time || !patient) return;
      const status: AppointmentStatus =
        p.q === 'COMPLETED' ? 'COMPLETED' : p.q === 'WAITING' ? 'CHECKED_IN' : 'CONFIRMED';
      const appt = add({
        patientId: patient.id,
        doctorId: demoDoctor.id,
        date: today,
        time,
        reason: p.patientIdx === 0 ? 'Persistent cough' : (REASONS[i % REASONS.length] ?? null),
        status,
      });
      queue.push({
        id: nextId('q'),
        appointmentId: appt.id,
        doctorId: demoDoctor.id,
        patientId: patient.id,
        number: i + 1,
        priority: p.priority,
        status: p.q,
        checkedInAt: p.q === 'NOT_CHECKED_IN' ? null : minutesAgo(90 - i * 9, now),
        calledAt: p.q === 'COMPLETED' ? minutesAgo(80 - i * 12, now) : null,
        startedAt: p.q === 'COMPLETED' ? minutesAgo(78 - i * 12, now) : null,
        completedAt: p.q === 'COMPLETED' ? minutesAgo(66 - i * 12, now) : null,
      });
    });
  }

  // Other doctors' queues today: first third done, one in consultation, some waiting.
  for (const doctor of doctors.slice(1)) {
    const todays = appointments
      .filter((a) => a.doctorId === doctor.id && a.date === today && a.status === 'CONFIRMED')
      .sort(compareDateTime);
    todays.forEach((a, i) => {
      const share = i / Math.max(1, todays.length);
      let q: QueueStatus = 'NOT_CHECKED_IN';
      if (share < 0.3) q = 'COMPLETED';
      else if (i === Math.ceil(todays.length * 0.3)) q = 'IN_CONSULTATION';
      else if (share < 0.7) q = 'WAITING';
      a.status = q === 'COMPLETED' ? 'COMPLETED' : q === 'IN_CONSULTATION' ? 'IN_CONSULTATION' : q === 'WAITING' ? 'CHECKED_IN' : 'CONFIRMED';
      a.history = historyFor(a.status, a.date, a.time);
      queue.push({
        id: nextId('q'),
        appointmentId: a.id,
        doctorId: doctor.id,
        patientId: a.patientId,
        number: i + 1,
        priority: 'NORMAL',
        status: q,
        checkedInAt: q === 'NOT_CHECKED_IN' ? null : minutesAgo(60 - i * 3, now),
        calledAt: null,
        startedAt: q === 'IN_CONSULTATION' ? minutesAgo(5, now) : null,
        completedAt: null,
      });
    });
  }

  // Demo patient's other appointments (past, cancelled, upcoming).
  const byId = (id: string) => doctors.find((d) => d.id === id);
  const demoPlans: { doctorId: string; offset: number; status: AppointmentStatus; reason: string | null }[] = [
    { doctorId: 'doc-2', offset: -6, status: 'COMPLETED', reason: 'Blood pressure review' },
    { doctorId: 'doc-4', offset: -3, status: 'CANCELLED', reason: 'Skin rash' },
    { doctorId: 'doc-3', offset: 2, status: 'CONFIRMED', reason: 'Child vaccination question' },
    { doctorId: 'doc-1', offset: 8, status: 'REQUESTED', reason: null },
  ];
  for (const plan of demoPlans) {
    const doctor = byId(plan.doctorId);
    if (!doctor) continue;
    const date = plan.offset < 0 ? addDays(today, plan.offset) : nextWorkingDate(doctor, addDays(today, plan.offset));
    const times = doctorSlotTimes(doctor, date);
    const time = times[Math.min(2, Math.max(0, times.length - 1))] ?? '09:00';
    // Free the slot if a background booking holds it.
    for (let i = appointments.length - 1; i >= 0; i -= 1) {
      const a = appointments[i];
      if (a && a.doctorId === doctor.id && a.date === date && a.time === time) appointments.splice(i, 1);
    }
    add({ patientId: DEMO_PATIENT_ID, doctorId: doctor.id, date, time, reason: plan.reason, status: plan.status });
  }

  const users: MockUser[] = [
    {
      id: 'u-pat-1',
      role: 'PATIENT',
      fullName: patients[0]?.fullName ?? 'Demo Patient',
      email: DEMO_EMAILS.patient,
      password: null,
      patientId: DEMO_PATIENT_ID,
    },
    ...doctors.map((d) => ({
      id: d.userId,
      role: 'DOCTOR',
      fullName: d.fullName,
      email: d.email,
      password: null,
      doctorId: d.id,
    })),
    { id: 'u-staff-1', role: 'RECEPTIONIST', fullName: 'Reception Demo', email: DEMO_EMAILS.staff, password: null },
  ];

  return { today, doctors, patients, appointments, queue, users, seq, lastAutoAdvance: now.getTime() };
}

/**
 * One database per hospital branch (each branch runs its own system). Seed = hash of the branch id,
 * so doctors, appointments and queues differ per branch. Without a branch the default seed is used.
 */
const dbs = new Map<string, MockDb>();
let baseNow: Date | null = null;
let defaultSeed = DEFAULT_SEED;

export function getDb(branchId: string = selectedBranchId()): MockDb {
  let d = dbs.get(branchId);
  if (!d) {
    const now = baseNow ?? new Date();
    d = branchId === NO_BRANCH_ID ? createMockDb(now, defaultSeed) : createMockDb(now, hashSeed(branchId), true);
    dbs.set(branchId, d);
  }
  return d;
}

/** Drops every branch database; the default one is rebuilt with `now` and `seed`. */
export function resetMockDb(now?: Date, seed?: number): MockDb {
  dbs.clear();
  baseNow = now ?? null;
  defaultSeed = seed ?? DEFAULT_SEED;
  return getDb(NO_BRANCH_ID);
}

export function nextSeq(prefix: string): string {
  const d = getDb();
  d.seq += 1;
  return `${prefix}-${d.seq}`;
}

/** "Kasun P." — first name and last initial, as shown in queue lists. */
export function queueDisplayName(fullName: string): string {
  const last = lastName(fullName);
  const first = firstName(fullName);
  return first === last ? first : `${first} ${last[0] ?? ''}.`;
}

export function queueNumberLabel(letter: string, n: number): string {
  return `${letter}-${pad(n, 2)}`;
}

/** Colombo "now" helpers kept here so tests can reason about cut-offs. */
export function nowColombo(now: Date = new Date()): { date: string; time: string } {
  return { date: todayColombo(now), time: nowTimeColombo(now) };
}
