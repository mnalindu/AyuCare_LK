import type { z } from 'zod';

import * as types from '@/types';

/**
 * One synthetic example for every answer of API_CONTRACT.md sections 3 to 8. No real person, phone or hospital.
 * `contracts.test.ts` parses them and compares `docs/mobile/v3/schemas/<Type>.json` with the zod types.
 */
type Contract = { schema: z.ZodType; fixture: unknown };

const doctor = { id: 'doc-1', fullName: 'Sample Doctor', specialty: 'General Medicine' };
const at = '2026-12-10T09:30:00+05:30';

const visitSummary = { id: 'vis-1', date: '2026-12-04', time: '09:30', doctor, released: true, diagnosis: 'Sample diagnosis' };

const billSummary = {
  id: 'bill-1',
  number: 'B-0001',
  kind: 'PHARMACY',
  issuedAt: at,
  status: 'PART_PAID',
  patient: { fullName: 'Sample Patient', patientNumber: 'PT-000001' },
  branch: { name: 'Sample Hospital', address: null, phone: null },
  subtotalCents: 150000,
  discountCents: 10000,
  totalCents: 140000,
  paidCents: 40000,
  balanceCents: 100000,
  payments: [{ id: 'pay-1', method: 'CASH', amountCents: 40000, paidAt: at }],
  appointmentId: null,
  pharmacyOrderId: 'ord-1',
};

export const contracts: Record<string, Contract> = {
  // Section 3: public
  BranchInfo: {
    schema: types.BranchInfoSchema,
    fixture: {
      name: 'Sample Hospital',
      chainName: null,
      city: 'Colombo',
      contact: { phone: '070 000 0001', email: null, address: null, emergencyPhone: null },
      location: { latitude: 6.9, longitude: 79.9 },
      openingHours: [{ day: 1, open: '08:00', close: '17:00' }],
      departments: [{ name: 'General Medicine', description: null }],
      services: ['General consultation'],
      features: { pharmacy: true, labs: true, bills: true, family: true, push: false, onlinePayment: false, delivery: false },
      updatedAt: at,
    },
  },
  PublicDoctor: { schema: types.PublicDoctorSchema, fixture: { ...doctor, availableDays: [1, 3, 5], room: 'Room 4', feeCents: 250000 } },
  DoctorToday: {
    schema: types.DoctorTodaySchema,
    fixture: {
      doctorId: 'doc-1',
      date: '2026-12-10',
      session: 'RUNNING',
      startsAt: '08:00',
      endsAt: '16:30',
      nowServing: 'A-04',
      waitingCount: 5,
      estimatedWaitMinutes: 40,
      updatedAt: at,
    },
  },
  // Section 4: booking and queue
  PatientProfile: {
    schema: types.PatientProfileSchema,
    fixture: {
      id: 'pat-1',
      patientNumber: 'PT-000001',
      fullName: 'Sample Patient',
      dateOfBirth: '1990-01-01',
      phone: '070 000 0001',
      email: 'sample@example.com',
      address: null,
    },
  },
  Doctor: { schema: types.DoctorSchema, fixture: { ...doctor, doctorLetter: 'A', nextAvailableDate: '2026-12-11' } },
  DayAvailability: { schema: types.DayAvailabilitySchema, fixture: { date: '2026-12-11', freeCount: 4 } },
  Slot: { schema: types.SlotSchema, fixture: { time: '09:30', available: true } },
  Appointment: {
    schema: types.AppointmentSchema,
    fixture: {
      id: 'apt-1',
      doctor,
      date: '2026-12-12',
      time: '09:30',
      reason: null,
      status: 'CONFIRMED',
      canCancel: true,
      canReschedule: true,
      history: [{ status: 'CONFIRMED', at }],
      createdAt: at,
    },
  },
  PatientQueue: {
    schema: types.PatientQueueSchema,
    fixture: {
      appointmentId: 'apt-1',
      doctorName: 'Sample Doctor',
      queueNumber: '6',
      status: 'WAITING',
      patientsAhead: 2,
      estimatedWaitMinutes: 30,
      progress: 0.4,
      updatedAt: at,
    },
  },
  VisitPass: {
    schema: types.VisitPassSchema,
    fixture: { token: 'sample-token', shortCode: 'K7M2QX', expiresAt: at, appointmentId: 'apt-1' },
  },
  // Section 5: records
  VisitSummary: { schema: types.VisitSummarySchema, fixture: visitSummary },
  VisitDetail: {
    schema: types.VisitDetailSchema,
    fixture: {
      ...visitSummary,
      complaints: 'Sample complaint',
      findings: null,
      vitals: [{ code: 'PULSE', label: 'Pulse', value: 72, unit: 'bpm' }],
      prescriptionIds: ['rx-1'],
      labReportIds: [],
      billId: 'bill-1',
    },
  },
  HealthSummary: {
    schema: types.HealthSummarySchema,
    fixture: {
      allergies: [{ id: 'alg-1', substance: 'Penicillin', reaction: null, severity: 'SEVERE' }],
      allergiesReviewedAt: at,
      history: [{ id: 'his-1', summary: 'Sample history', recordedAt: at }],
    },
  },
  Allergy: { schema: types.AllergySchema, fixture: { id: 'alg-1', substance: 'Penicillin', reaction: 'Rash', severity: null } },
  Prescription: {
    schema: types.PrescriptionSchema,
    fixture: {
      id: 'rx-1',
      number: 'RX-0001',
      issuedAt: at,
      doctor,
      visitId: 'vis-1',
      notes: null,
      items: [
        {
          id: 'rxi-1',
          medicineName: 'Sample medicine',
          strength: '500 mg',
          dose: '1 tablet',
          route: 'Oral',
          frequency: 'BD',
          durationDays: 5,
          quantity: 10,
          instructions: null,
        },
      ],
      pharmacyOrderId: null,
    },
  },
  LabReport: {
    schema: types.LabReportSchema,
    fixture: {
      id: 'lab-1',
      number: 'L-0001',
      title: 'Sample test',
      status: 'RELEASED',
      orderedAt: at,
      releasedAt: at,
      doctor: { id: 'doc-1', fullName: 'Sample Doctor' },
      comment: null,
      results: [{ code: 'GLU', name: 'Glucose', value: '130', numericValue: 130, unit: 'mg/dL', referenceRange: '70 - 100', flag: 'HIGH' }],
    },
  },
  LabTrend: {
    schema: types.LabTrendSchema,
    fixture: { testCode: 'GLU', name: 'Glucose', unit: 'mg/dL', points: [{ at, value: 130 }] },
  },
  // Section 6: pharmacy
  PharmacyOrder: {
    schema: types.PharmacyOrderSchema,
    fixture: {
      id: 'ord-1',
      number: 'P-0001',
      kind: 'NEW',
      prescriptionId: 'rx-1',
      createdAt: at,
      updatedAt: at,
      note: null,
      status: 'SUBMITTED',
      statusReason: null,
      canCancel: true,
      billId: null,
      totalCents: null,
      items: [
        {
          id: 'ordi-1',
          medicineName: 'Sample medicine',
          strength: null,
          quantity: 10,
          available: null,
          unitPriceCents: null,
          lineTotalCents: null,
          pharmacistNote: null,
        },
      ],
      history: [{ status: 'SUBMITTED', at }],
    },
  },
  // Section 7: bills
  BillSummary: { schema: types.BillSummarySchema, fixture: billSummary },
  Bill: {
    schema: types.BillSchema,
    fixture: {
      ...billSummary,
      lines: [{ id: 'line-1', description: 'Sample medicine', quantity: 10, unitPriceCents: 15000, totalCents: 150000 }],
    },
  },
  // Section 8: notifications, family, privacy, tracker
  PatientNotification: {
    schema: types.PatientNotificationSchema,
    fixture: {
      id: 'ntf-1',
      type: 'BILL_READY',
      title: 'Bill ready',
      body: 'Open the app to see it.',
      target: { screen: 'bill', id: 'bill-1' },
      createdAt: at,
      readAt: null,
    },
  },
  UnreadCount: { schema: types.UnreadCountSchema, fixture: { count: 2 } },
  DeviceSession: {
    schema: types.DeviceSessionSchema,
    fixture: { id: 'ses-1', deviceName: null, createdAt: at, lastUsedAt: at, current: true },
  },
  FamilyLink: {
    schema: types.FamilyLinkSchema,
    fixture: { id: 'fam-1', patientId: null, fullName: null, relationship: 'CHILD', status: 'PENDING', expiresAt: null },
  },
  AccessLogEntry: { schema: types.AccessLogEntrySchema, fixture: { id: 'log-1', actorRole: 'DOCTOR', action: 'VIEW_VISIT', at } },
  Consent: { schema: types.ConsentSchema, fixture: { requiredVersion: 'sample-1', acceptedVersion: null, acceptedAt: null } },
  PatientRequest: {
    schema: types.PatientRequestSchema,
    fixture: { id: 'req-1', type: 'CORRECTION', status: 'PENDING', message: 'Sample message', createdAt: at, decidedAt: null },
  },
  ReauthResult: { schema: types.ReauthResultSchema, fixture: { reauthToken: 'sample-reauth', expiresIn: 300 } },
  HealthReading: {
    schema: types.HealthReadingSchema,
    fixture: { id: 'read-1', type: 'BLOOD_PRESSURE', value: 120, value2: 80, unit: 'mmHg', takenAt: at, note: null },
  },
};
