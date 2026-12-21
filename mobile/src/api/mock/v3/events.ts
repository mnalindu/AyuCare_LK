/**
 * What happens by itself in the demo, brought up to date before each answer:
 * a completed visit makes a visit record and a bill, and a pharmacy order is accepted and then ready.
 * Prices and sums are made here because this file plays the server.
 */
import type { Bill } from '@/types';

import { mockConfig } from '../core';
import { getDb } from '../db';
import { autoAdvance } from '../queueRules';

import { sampleBranchName } from './branches';
import { billFrom, doctorFeeCents, getV3Db, medicinePriceCents, type MockV3Db, type StoredOrder } from './db';
import { featuresOf } from './features';

type NewBill = Pick<Bill, 'kind' | 'issuedAt' | 'lines'> & Partial<Pick<Bill, 'appointmentId' | 'pharmacyOrderId'>>;

/** Makes the bill and its notification, and gives the bill id. */
function addBill(db: MockV3Db, patientId: string, input: NewBill): string | null {
  const patient = getDb(db.branchId).patients.find((p) => p.id === patientId);
  if (!patient) return null;
  const bill = billFrom({
    ...input,
    id: db.nextId('bill'),
    number: db.nextNumber('B'),
    patient: { fullName: patient.fullName, patientNumber: patient.patientNumber },
    branchName: sampleBranchName(db.branchId),
  });
  db.bills.push({ patientId, data: bill });
  db.notifications.push({
    patientId,
    data: {
      id: db.nextId('ntf'),
      type: 'BILL_READY',
      title: 'You have a new bill',
      body: 'Open the app to see it.',
      target: { screen: 'bill', id: bill.id },
      createdAt: bill.issuedAt,
      readAt: null,
    },
  });
  return bill.id;
}

function finishVisits(db: MockV3Db, patientId: string): void {
  const base = getDb(db.branchId);
  for (const a of base.appointments) {
    if (a.patientId !== patientId || a.status !== 'COMPLETED' || a.date < base.today) continue;
    if (db.visits.some((v) => v.appointmentId === a.id)) continue;
    const doctor = base.doctors.find((d) => d.id === a.doctorId);
    if (!doctor) continue;
    const fee = doctorFeeCents(doctor.id);
    const billId = addBill(db, patientId, {
      kind: 'CONSULTATION',
      issuedAt: a.history[a.history.length - 1]?.at ?? mockConfig.now().toISOString(),
      lines: [
        { id: db.nextId('line'), description: `Consultation, ${doctor.specialty}`, quantity: 1, unitPriceCents: fee, totalCents: fee },
      ],
      appointmentId: a.id,
    });
    db.visits.push({
      patientId,
      appointmentId: a.id,
      billId,
      data: {
        id: db.nextId('vis'),
        date: a.date,
        time: a.time,
        doctor: { id: doctor.id, fullName: doctor.fullName, specialty: doctor.specialty },
        // The doctor has not signed the summary yet.
        released: false,
        diagnosis: null,
        complaints: null,
        findings: null,
        vitals: [],
      },
    });
  }
}

function setPrices(order: StoredOrder): void {
  // With three or more medicines the last one is out of stock, so that this case can be seen.
  const missing = order.items.length >= 3 ? order.items.length - 1 : -1;
  order.items = order.items.map((item, i) => {
    if (i === missing) return { ...item, available: false, pharmacistNote: 'Not in stock' };
    const unitPriceCents = medicinePriceCents(item.medicineName);
    return { ...item, available: true, unitPriceCents, lineTotalCents: unitPriceCents * (item.quantity ?? 1) };
  });
  order.totalCents = order.items.reduce((sum, i) => sum + (i.lineTotalCents ?? 0), 0);
}

function moveOrder(db: MockV3Db, patientId: string, order: StoredOrder): void {
  const start = Date.parse(order.createdAt);
  const steps = Math.floor((mockConfig.now().getTime() - start) / mockConfig.orderStepMs);
  const moveTo = (status: StoredOrder['status'], step: number) => {
    const at = new Date(start + step * mockConfig.orderStepMs).toISOString();
    order.status = status;
    order.updatedAt = at;
    order.history.push({ status, at });
  };
  if (order.status === 'SUBMITTED' && steps >= 1) {
    setPrices(order);
    moveTo('ACCEPTED', 1);
  }
  if (order.status === 'ACCEPTED' && steps >= 2) {
    moveTo('READY', 2);
    const lines = order.items.flatMap((i) =>
      i.unitPriceCents === null || i.lineTotalCents === null
        ? []
        : [
            {
              id: db.nextId('line'),
              description: i.medicineName,
              quantity: i.quantity ?? 1,
              unitPriceCents: i.unitPriceCents,
              totalCents: i.lineTotalCents,
            },
          ],
    );
    addBill(db, patientId, { kind: 'PHARMACY', issuedAt: order.updatedAt, lines, pharmacyOrderId: order.id });
  }
}

/** The demo data of the selected branch, up to date for this patient. */
export function currentV3Db(patientId: string): MockV3Db {
  autoAdvance();
  const db = getV3Db();
  finishVisits(db, patientId);
  if (featuresOf(db.branchId).pharmacy && mockConfig.orderStepMs > 0) {
    for (const row of db.orders) if (row.patientId === patientId) moveOrder(db, patientId, row.data);
  }
  return db;
}
