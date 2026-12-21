/**
 * Demo data of the v3 areas: records, pharmacy, bills, notifications, family, privacy and tracker.
 * Synthetic only. One set per branch database: it is built from that database, belongs to it and
 * disappears with it. The same branch and the same date always give the same data.
 */
import { addDays } from '@/lib/datetime';
import { NO_BRANCH_ID, selectedBranchId } from '@/session/branch';
import type {
  AccessLogEntry,
  Bill,
  BillStatus,
  Consent,
  DeviceSession,
  DoctorRef,
  FamilyLink,
  HealthReading,
  HealthSummary,
  LabReport,
  LabResult,
  PatientNotification,
  PatientRequest,
  Payment,
  PharmacyOrder,
  Prescription,
  PrescriptionItem,
  VisitDetail,
} from '@/types';

import { createRng, DEFAULT_SEED, DEMO_PATIENT_ID, getDb, hashSeed, type MockDb } from '../db';

import { sampleBranchName } from './branches';
import { featuresOf } from './features';

/** A row and the patient it belongs to. */
export type Owned<T> = { patientId: string; data: T };
type VisitRow = Owned<Omit<VisitDetail, 'billId' | 'prescriptionIds' | 'labReportIds'>> & {
  appointmentId: string | null;
  billId: string | null;
};
type PrescriptionRow = Owned<Omit<Prescription, 'pharmacyOrderId'>>;
type LabRow = Owned<LabReport> & { visitId: string | null };
/** What is stored of an order; the rest is worked out for each answer. */
export type StoredOrder = Omit<PharmacyOrder, 'canCancel' | 'billId'>;

export type MockV3Db = {
  branchId: string;
  visits: VisitRow[];
  summaries: Owned<HealthSummary>[];
  prescriptions: PrescriptionRow[];
  labs: LabRow[];
  orders: Owned<StoredOrder>[];
  /** Account, kind of item and idempotency key -> id of the item that was made. */
  createdBy: Map<string, string>;
  bills: Owned<Bill>[];
  notifications: Owned<PatientNotification>[];
  family: Owned<FamilyLink>[];
  sessions: Owned<DeviceSession>[];
  accessLog: Owned<AccessLogEntry>[];
  consents: Map<string, Consent>;
  requests: Owned<PatientRequest>[];
  readings: Owned<HealthReading>[];
  /** Appointments with feedback. */
  feedback: Set<string>;
  /** Proofs of a password entered again -> when they end. */
  reauth: Map<string, number>;
  nextId: (prefix: string) => string;
  nextNumber: (prefix: string) => string;
};

export const CONSENT_VERSION = 'demo-1';
/** Until the consent screen exists (F14), the demo counts consent as given. */
export const demoConsent = (): Consent => ({
  requiredVersion: CONSENT_VERSION,
  acceptedVersion: CONSENT_VERSION,
  acceptedAt: '2026-01-01T09:00:00+05:30',
});

const at = (date: string, time: string) => `${date}T${time}:00+05:30`;
const own = <T>(data: T): Owned<T> => ({ patientId: DEMO_PATIENT_ID, data });

type Medicine = Omit<PrescriptionItem, 'id'>;
const medicine = (
  medicineName: string,
  strength: string | null,
  frequency: string,
  durationDays: number,
  quantity: number,
  instructions: string | null,
): Medicine => ({ medicineName, strength, dose: '1 tablet', route: 'Oral', frequency, durationDays, quantity, instructions });

/** Invented sample cases. They describe no real person and are not advice. */
const CASES: { diagnosis: string; complaints: string; findings: string | null; medicines: Medicine[] }[] = [
  {
    diagnosis: 'Common cold',
    complaints: 'Runny nose and cough for three days',
    findings: 'Throat slightly red. Chest clear.',
    medicines: [
      medicine('Paracetamol', '500 mg', 'TDS', 3, 9, 'After meals'),
      medicine('Cetirizine', '10 mg', 'Nocte', 5, 5, null),
      medicine('Vitamin C', '100 mg', 'OD', 10, 10, null),
    ],
  },
  {
    diagnosis: 'High blood pressure, follow-up',
    complaints: 'Planned review',
    findings: null,
    medicines: [medicine('Losartan', '50 mg', 'Mane', 30, 30, null)],
  },
  {
    diagnosis: 'Tension headache',
    complaints: 'Headache in the evening for one week',
    findings: 'Examination without special findings.',
    medicines: [medicine('Paracetamol', '500 mg', 'As needed', 5, 10, 'Only when there is pain')],
  },
  {
    diagnosis: 'Allergic rhinitis',
    complaints: 'Sneezing in the morning',
    findings: 'Nose lining slightly swollen.',
    medicines: [medicine('Loratadine', '10 mg', 'OD', 14, 14, null)],
  },
  {
    diagnosis: 'Gastritis',
    complaints: 'Burning in the upper stomach after meals',
    findings: 'Mild tenderness in the upper stomach.',
    medicines: [
      medicine('Omeprazole', '20 mg', 'BD', 14, 28, 'Before meals'),
      medicine('Antacid', null, 'After meals', 7, 21, 'Chew the tablet'),
    ],
  },
];

type BillInput = Pick<Bill, 'id' | 'number' | 'kind' | 'issuedAt' | 'patient' | 'lines'> & {
  branchName: string;
  discountCents?: number;
  payments?: Payment[];
  isVoid?: boolean;
  appointmentId?: string | null;
  pharmacyOrderId?: string | null;
};

/** This file plays the server, so sums are made here and never in a screen. */
export function billFrom(input: BillInput): Bill {
  const { id, number, kind, issuedAt, patient, lines, branchName, discountCents = 0, payments = [], isVoid = false } = input;
  const subtotalCents = lines.reduce((sum, l) => sum + l.totalCents, 0);
  const totalCents = subtotalCents - discountCents;
  const paidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);
  const status: BillStatus = isVoid ? 'VOID' : paidCents === 0 ? 'UNPAID' : paidCents < totalCents ? 'PART_PAID' : 'PAID';
  return {
    id,
    number,
    kind,
    issuedAt,
    status,
    patient,
    branch: { name: branchName, address: null, phone: null },
    lines,
    subtotalCents,
    discountCents,
    totalCents,
    paidCents,
    balanceCents: isVoid ? 0 : totalCents - paidCents,
    payments,
    appointmentId: input.appointmentId ?? null,
    pharmacyOrderId: input.pharmacyOrderId ?? null,
  };
}

/** Sample fee of a doctor: 2,000 to 3,500 rupees in steps of 500. */
export function doctorFeeCents(doctorId: string): number {
  return 200_000 + (hashSeed(doctorId) % 4) * 50_000;
}

/** Sample price of one piece of a medicine: 5 to 44 rupees. */
export function medicinePriceCents(name: string): number {
  return 500 + (hashSeed(name) % 40) * 100;
}

type VisitPlan = {
  date: string;
  time: string;
  doctorId: string;
  signed: boolean;
  bill: 'PART' | 'UNPAID' | 'PAID' | 'DISCOUNT' | 'VOID';
  appointmentId: string | null;
};

const GLUCOSE_LOW = 70;
const GLUCOSE_HIGH = 100;

function glucose(value: number): LabResult {
  return {
    code: 'GLU',
    name: 'Fasting blood glucose',
    value: String(value),
    numericValue: value,
    unit: 'mg/dL',
    referenceRange: `${GLUCOSE_LOW} - ${GLUCOSE_HIGH}`,
    flag: value > GLUCOSE_HIGH ? 'HIGH' : value < GLUCOSE_LOW ? 'LOW' : null,
  };
}

const ketones: LabResult = {
  code: 'KET',
  name: 'Ketones',
  value: 'Negative',
  numericValue: null,
  unit: null,
  referenceRange: 'Negative',
  flag: null,
};

function build(base: MockDb, branchId: string): MockV3Db {
  const seed = branchId === NO_BRANCH_ID ? DEFAULT_SEED : hashSeed(branchId);
  const rng = createRng(seed ^ 0x3c6ef372);
  const tag = seed.toString(36);
  const features = featuresOf(branchId);
  const { today } = base;
  const day = (offset: number) => addDays(today, offset);
  const between = (min: number, max: number) => min + Math.floor(rng() * (max - min + 1));
  let ids = 0;
  let numbers = between(1000, 8000);
  const nextId = (prefix: string) => `${prefix}-${tag}-${(ids += 1)}`;
  const nextNumber = (prefix: string) => `${prefix}-${String((numbers += 1)).padStart(6, '0')}`;

  const db: MockV3Db = {
    branchId,
    visits: [],
    summaries: [],
    prescriptions: [],
    labs: [],
    orders: [],
    createdBy: new Map(),
    bills: [],
    notifications: [],
    family: [],
    sessions: [],
    accessLog: [],
    consents: new Map(),
    requests: [],
    readings: [],
    feedback: new Set(),
    reauth: new Map(),
    nextId,
    nextNumber,
  };

  const me = base.patients.find((p) => p.id === DEMO_PATIENT_ID);
  if (!me) return db;
  const patient = { fullName: me.fullName, patientNumber: me.patientNumber };
  const branchName = sampleBranchName(branchId);
  const doctorRef = (id: string): DoctorRef => {
    const d = base.doctors.find((x) => x.id === id) ?? base.doctors[0];
    return { id: d?.id ?? id, fullName: d?.fullName ?? '', specialty: d?.specialty ?? '' };
  };
  const payment = (amountCents: number, date: string, method: Payment['method']): Payment => ({
    id: nextId('pay'),
    method,
    amountCents,
    paidAt: at(date, '12:10'),
  });

  // Visits of the past year. The newest one belongs to the completed demo appointment.
  const last = base.appointments.find((a) => a.patientId === DEMO_PATIENT_ID && a.status === 'COMPLETED' && a.date < today);
  const shift = between(0, 3);
  const firstCase = between(0, CASES.length - 1);
  const plans: VisitPlan[] = [
    {
      date: last?.date ?? day(-6),
      time: last?.time ?? '09:00',
      doctorId: last?.doctorId ?? 'doc-2',
      signed: true,
      bill: 'PART',
      appointmentId: last?.id ?? null,
    },
    { date: day(-20 - shift), time: '10:15', doctorId: 'doc-6', signed: false, bill: 'UNPAID', appointmentId: null },
    { date: day(-45 - shift), time: '08:45', doctorId: 'doc-1', signed: true, bill: 'DISCOUNT', appointmentId: null },
    { date: day(-100 - shift), time: '09:30', doctorId: 'doc-1', signed: true, bill: 'PAID', appointmentId: null },
    { date: day(-190 - shift), time: '14:30', doctorId: 'doc-4', signed: true, bill: 'VOID', appointmentId: null },
  ];
  plans.forEach((plan, i) => {
    const sample = CASES[(firstCase + i) % CASES.length];
    if (!sample) return;
    const doctor = doctorRef(plan.doctorId);
    const id = nextId('vis');
    const { signed } = plan;

    const fee = doctorFeeCents(plan.doctorId);
    const discountCents = plan.bill === 'DISCOUNT' ? 25_000 : 0;
    const paid = plan.bill === 'PART' ? 100_000 : plan.bill === 'PAID' || plan.bill === 'DISCOUNT' ? fee - discountCents : 0;
    const bill = billFrom({
      id: nextId('bill'),
      number: nextNumber('B'),
      kind: 'CONSULTATION',
      issuedAt: at(plan.date, '15:30'),
      patient,
      branchName,
      lines: [{ id: nextId('line'), description: `Consultation, ${doctor.specialty}`, quantity: 1, unitPriceCents: fee, totalCents: fee }],
      discountCents,
      payments: paid > 0 ? [payment(paid, plan.date, plan.bill === 'PAID' ? 'CARD' : 'CASH')] : [],
      isVoid: plan.bill === 'VOID',
      appointmentId: plan.appointmentId,
    });
    db.bills.push(own(bill));

    db.visits.push({
      ...own({
        id,
        date: plan.date,
        time: plan.time,
        doctor,
        released: signed,
        diagnosis: signed ? sample.diagnosis : null,
        complaints: signed ? sample.complaints : null,
        findings: signed ? sample.findings : null,
        vitals: signed
          ? [
              { code: 'BP_SYSTOLIC', label: 'Blood pressure, upper', value: between(112, 138), unit: 'mmHg' },
              { code: 'BP_DIASTOLIC', label: 'Blood pressure, lower', value: between(70, 88), unit: 'mmHg' },
              { code: 'PULSE', label: 'Pulse', value: between(64, 88), unit: 'bpm' },
              { code: 'TEMPERATURE', label: 'Temperature', value: between(365, 374) / 10, unit: '°C' },
            ]
          : [],
      }),
      appointmentId: plan.appointmentId,
      billId: bill.id,
    });
    if (signed) {
      db.prescriptions.push(
        own({
          id: nextId('rx'),
          number: nextNumber('RX'),
          issuedAt: at(plan.date, '15:00'),
          doctor,
          visitId: id,
          notes: null,
          items: sample.medicines.map((m) => ({ ...m, id: nextId('rxi') })),
        }),
      );
    }
  });

  if (features.labs) {
    const addLab = (visit: VisitRow | undefined, title: string, results: LabResult[] | null) => {
      if (!visit) return;
      const { id, date, doctor } = visit.data;
      db.labs.push({
        ...own({
          id: nextId('lab'),
          number: nextNumber('L'),
          title,
          status: results ? 'RELEASED' : 'PROCESSING',
          orderedAt: at(date, '15:10'),
          releasedAt: results ? at(addDays(date, 1), '16:00') : null,
          doctor: { id: doctor.id, fullName: doctor.fullName },
          comment: null,
          results: results ?? [],
        }),
        visitId: id,
      });
    };
    for (const i of [2, 3, 4]) addLab(db.visits[i], 'Fasting blood glucose', [glucose(between(88, 118)), ketones]);
    addLab(db.visits[0], 'Full blood count', null);
  }

  // An older prescription was collected at the hospital pharmacy. The newest one has no order yet.
  const collected = db.prescriptions[1]?.data;
  if (features.pharmacy && collected) {
    const date = collected.issuedAt.slice(0, 10);
    const orderId = nextId('ord');
    const items = collected.items.map((i) => {
      const unitPriceCents = medicinePriceCents(i.medicineName);
      const quantity = i.quantity ?? 1;
      return {
        id: nextId('ordi'),
        medicineName: i.medicineName,
        strength: i.strength,
        quantity,
        available: true,
        unitPriceCents,
        lineTotalCents: unitPriceCents * quantity,
        pharmacistNote: null,
      };
    });
    const total = items.reduce((sum, i) => sum + i.lineTotalCents, 0);
    db.bills.push(
      own(
        billFrom({
          id: nextId('bill'),
          number: nextNumber('B'),
          kind: 'PHARMACY',
          issuedAt: at(date, '16:10'),
          patient,
          branchName,
          lines: items.map((i) => ({
            id: nextId('line'),
            description: i.medicineName,
            quantity: i.quantity,
            unitPriceCents: i.unitPriceCents,
            totalCents: i.lineTotalCents,
          })),
          payments: [{ ...payment(total, date, 'CASH'), paidAt: at(date, '16:30') }],
          pharmacyOrderId: orderId,
        }),
      ),
    );
    db.orders.push(
      own({
        id: orderId,
        number: nextNumber('P'),
        kind: 'NEW',
        prescriptionId: collected.id,
        createdAt: at(date, '15:40'),
        updatedAt: at(date, '16:30'),
        note: null,
        status: 'COLLECTED',
        statusReason: null,
        totalCents: total,
        items,
        history: [
          { status: 'SUBMITTED', at: at(date, '15:40') },
          { status: 'ACCEPTED', at: at(date, '15:50') },
          { status: 'READY', at: at(date, '16:10') },
          { status: 'COLLECTED', at: at(date, '16:30') },
        ],
      }),
    );
  }

  db.summaries.push(
    own({
      allergies: me.allergies ? [{ id: nextId('alg'), substance: me.allergies, reaction: 'Skin rash', severity: 'MODERATE' }] : [],
      allergiesReviewedAt: at(plans[2]?.date ?? day(-45), '09:00'),
      history: [{ id: nextId('his'), summary: 'Appendix removed as a child', recordedAt: at(plans[4]?.date ?? day(-190), '14:45') }],
    }),
  );

  // Notification texts name no illness, medicine, result or amount.
  const note = (data: Omit<PatientNotification, 'id'>) => db.notifications.push(own({ id: nextId('ntf'), ...data }));
  const partPaid = db.bills.find((b) => b.data.status === 'PART_PAID')?.data;
  const lab = db.labs[0]?.data;
  if (partPaid) {
    note({
      type: 'BILL_READY',
      title: 'You have a new bill',
      body: 'Open the app to see it.',
      target: { screen: 'bill', id: partPaid.id },
      createdAt: partPaid.issuedAt,
      readAt: null,
    });
  }
  if (lab?.releasedAt) {
    note({
      type: 'LAB_RELEASED',
      title: 'A lab report is ready',
      body: 'Open the app to see it.',
      target: { screen: 'lab', id: lab.id },
      createdAt: lab.releasedAt,
      readAt: at(day(-40), '08:00'),
    });
  }
  note({
    type: 'FAMILY_APPROVED',
    title: 'Family link approved',
    body: 'You can now choose this profile.',
    target: { screen: 'family', id: null },
    createdAt: at(day(-30), '15:00'),
    readAt: null,
  });

  const relative = base.patients[4];
  if (relative) {
    db.family.push(
      own({
        id: nextId('fam'),
        patientId: relative.id,
        fullName: relative.fullName,
        relationship: 'OTHER',
        status: 'APPROVED',
        expiresAt: at(day(335), '00:00'),
      }),
      own({ id: nextId('fam'), patientId: null, fullName: null, relationship: 'CHILD', status: 'PENDING', expiresAt: null }),
    );
  }

  db.sessions.push(
    own({ id: nextId('ses'), deviceName: 'This phone', createdAt: at(day(-2), '18:00'), lastUsedAt: at(day(-1), '20:30'), current: true }),
    own({
      id: nextId('ses'),
      deviceName: 'Sample tablet',
      createdAt: at(day(-60), '20:00'),
      lastUsedAt: at(day(-12), '21:15'),
      current: false,
    }),
  );
  const log: [offset: number, time: string, role: string, action: string][] = [
    [-1, '15:20', 'RECEPTIONIST', 'VIEW_PROFILE'],
    [-6, '09:05', 'DOCTOR', 'VIEW_VISITS'],
    [-6, '08:40', 'RECEPTIONIST', 'VIEW_PROFILE'],
  ];
  for (const [offset, time, actorRole, action] of log) {
    db.accessLog.push(own({ id: nextId('log'), actorRole, action, at: at(day(offset), time) }));
  }
  db.requests.push(
    own({
      id: nextId('req'),
      type: 'CORRECTION',
      status: 'COMPLETED',
      message: 'The time of my last visit is wrong.',
      createdAt: at(day(-35), '10:00'),
      decidedAt: at(day(-33), '14:00'),
    }),
  );

  const reading = (offset: number, time: string, data: Omit<HealthReading, 'id' | 'takenAt' | 'note'>) =>
    db.readings.push(own({ id: nextId('read'), ...data, takenAt: at(day(offset), time), note: null }));
  for (const offset of [-1, -4, -8, -15, -22]) {
    reading(offset, '07:10', { type: 'BLOOD_PRESSURE', value: between(112, 136), value2: between(70, 86), unit: 'mmHg' });
  }
  for (const offset of [-2, -9, -16])
    reading(offset, '06:45', { type: 'BLOOD_SUGAR', value: between(88, 120), value2: null, unit: 'mg/dL' });
  for (const offset of [-3, -17]) reading(offset, '07:00', { type: 'WEIGHT', value: between(580, 640) / 10, value2: null, unit: 'kg' });
  reading(-5, '07:15', { type: 'PULSE', value: between(64, 82), value2: null, unit: 'bpm' });
  reading(-21, '19:30', { type: 'TEMPERATURE', value: between(366, 375) / 10, value2: null, unit: '°C' });
  return db;
}

const built = new WeakMap<MockDb, MockV3Db>();

/** The v3 data of a branch (default: the selected one). `resetMockDb` drops it with its database. */
export function getV3Db(branchId: string = selectedBranchId()): MockV3Db {
  const base = getDb(branchId);
  let db = built.get(base);
  if (!db) {
    db = build(base, branchId);
    built.set(base, db);
  }
  return db;
}
