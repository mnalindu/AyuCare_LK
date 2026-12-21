import type { Bill, BillSummary, PharmacyOrder } from '@/types';

import type { BillsApi, PharmacyApi } from '../../contract';
import { conflict } from '../core';

import type { MockV3Db, StoredOrder } from './db';
import { CLOSED } from './records';
import { createOnce, forPatient, mine, newestFirst, nowIso, oneOf, paged } from './shared';

function orderView(db: MockV3Db, me: string, o: StoredOrder): PharmacyOrder {
  return {
    ...o,
    canCancel: o.status === 'SUBMITTED' || o.status === 'ACCEPTED',
    billId: mine(db.bills, me).find((b) => b.pharmacyOrderId === o.id)?.id ?? null,
  };
}

export const mockPharmacy: PharmacyApi = {
  listOrders: (page) =>
    forPatient(
      (db, me) =>
        paged(
          newestFirst(mine(db.orders, me), (o) => o.createdAt).map((o) => orderView(db, me, o)),
          page,
        ),
      'pharmacy',
    ),

  getOrder: (id) => forPatient((db, me) => orderView(db, me, oneOf(db.orders, me, id)), 'pharmacy'),

  createOrder: (input, idempotencyKey) =>
    forPatient((db, me) => {
      const order = createOnce<StoredOrder>(db, db.orders, me, 'order', idempotencyKey, () => {
        const rx = oneOf(db.prescriptions, me, input.prescriptionId);
        // A refill may follow a collected order; anything still open blocks a second one.
        const blocked = mine(db.orders, me).some(
          (o) => o.prescriptionId === rx.id && !CLOSED.includes(o.status) && (input.kind === 'NEW' || o.status !== 'COLLECTED'),
        );
        if (blocked) conflict('There is already an order for this prescription.', 'ORDER_EXISTS');
        const at = nowIso();
        return {
          id: db.nextId('ord'),
          number: db.nextNumber('P'),
          kind: input.kind,
          prescriptionId: rx.id,
          createdAt: at,
          updatedAt: at,
          note: input.note?.trim() || null,
          status: 'SUBMITTED',
          statusReason: null,
          totalCents: null,
          items: rx.items.map(({ medicineName, strength, quantity }) => ({
            id: db.nextId('ordi'),
            medicineName,
            strength,
            quantity,
            available: null,
            unitPriceCents: null,
            lineTotalCents: null,
            pharmacistNote: null,
          })),
          history: [{ status: 'SUBMITTED', at }],
        };
      });
      return orderView(db, me, order);
    }, 'pharmacy'),

  cancelOrder: (id, reason) =>
    forPatient((db, me) => {
      const order = oneOf(db.orders, me, id);
      if (!orderView(db, me, order).canCancel) conflict('This order can no longer be cancelled in the app.', 'ORDER_NOT_CANCELLABLE');
      const at = nowIso();
      order.status = 'CANCELLED';
      order.statusReason = reason?.trim() || null;
      order.updatedAt = at;
      order.history.push({ status: 'CANCELLED', at });
      return orderView(db, me, order);
    }, 'pharmacy'),
};

function billSummary({ lines: _lines, ...summary }: Bill): BillSummary {
  return summary;
}

export const mockBills: BillsApi = {
  listBills: (status, page) =>
    forPatient((db, me) => {
      const bills = mine(db.bills, me).filter((b) => status === null || b.status === status);
      return paged(newestFirst(bills, (b) => b.issuedAt).map(billSummary), page);
    }, 'bills'),

  getBill: (id) => forPatient((db, me) => oneOf(db.bills, me, id), 'bills'),
};
