import type { PharmacyOrder, Prescription, VisitDetail, VisitSummary } from '@/types';

import type { RecordsApi } from '../../contract';
import { notFound } from '../core';

import type { MockV3Db } from './db';
import { forPatient, mine, newestFirst, oneOf, paged } from './shared';

function visitDetail(db: MockV3Db, me: string, row: MockV3Db['visits'][number]): VisitDetail {
  const { id } = row.data;
  return {
    ...row.data,
    prescriptionIds: mine(db.prescriptions, me)
      .filter((p) => p.visitId === id)
      .map((p) => p.id),
    labReportIds: db.labs.filter((l) => l.patientId === me && l.visitId === id).map((l) => l.data.id),
    billId: row.billId,
  };
}

function visitSummary({ id, date, time, doctor, released, diagnosis }: VisitSummary): VisitSummary {
  return { id, date, time, doctor, released, diagnosis };
}

/** An order with one of these no longer blocks the prescription. */
export const CLOSED: readonly PharmacyOrder['status'][] = ['REJECTED', 'CANCELLED'];

function withOrder(db: MockV3Db, me: string, p: Omit<Prescription, 'pharmacyOrderId'>): Prescription {
  const orders = mine(db.orders, me).filter((o) => o.prescriptionId === p.id && !CLOSED.includes(o.status));
  return { ...p, pharmacyOrderId: newestFirst(orders, (o) => o.createdAt)[0]?.id ?? null };
}

export const mockRecords: RecordsApi = {
  listVisits: (page) =>
    forPatient((db, me) => paged(newestFirst(mine(db.visits, me), (v) => `${v.date}T${v.time}:00+05:30`).map(visitSummary), page)),

  getVisit: (id) =>
    forPatient((db, me) => visitDetail(db, me, db.visits.find((v) => v.patientId === me && v.data.id === id) ?? notFound())),

  getHealthSummary: () => forPatient((db, me) => mine(db.summaries, me)[0] ?? { allergies: [], allergiesReviewedAt: null, history: [] }),

  listPrescriptions: (page) =>
    forPatient((db, me) =>
      paged(
        newestFirst(mine(db.prescriptions, me), (p) => p.issuedAt).map((p) => withOrder(db, me, p)),
        page,
      ),
    ),

  getPrescription: (id) => forPatient((db, me) => withOrder(db, me, oneOf(db.prescriptions, me, id))),

  listLabReports: (page) =>
    forPatient(
      (db, me) =>
        paged(
          newestFirst(mine(db.labs, me), (l) => l.orderedAt),
          page,
        ),
      'labs',
    ),

  getLabReport: (id) => forPatient((db, me) => oneOf(db.labs, me, id), 'labs'),

  getLabTrend: (testCode, unit) =>
    forPatient((db, me) => {
      let name = testCode;
      const points = mine(db.labs, me).flatMap(({ status, releasedAt, results }) =>
        results.flatMap((r) => {
          if (status !== 'RELEASED' || releasedAt === null || r.code !== testCode || r.unit !== unit || r.numericValue === null) return [];
          name = r.name;
          return [{ at: releasedAt, value: r.numericValue }];
        }),
      );
      return { testCode, name, unit, points: newestFirst(points, (p) => p.at).reverse() };
    }, 'labs'),
};
