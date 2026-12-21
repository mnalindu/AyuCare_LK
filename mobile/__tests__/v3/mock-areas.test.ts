import AsyncStorage from '@react-native-async-storage/async-storage';

import { mockApi, mockConfig } from '@/api/mock';
import { getDb, resetMockDb } from '@/api/mock/db';
import { getV3Db } from '@/api/mock/v3/db';
import { sampleDirectory } from '@/config/directory.sample';
import { addDays } from '@/lib/datetime';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { contracts } from '../fixtures';
import { FIXED_NOW, setupMock, signInAs } from '../helpers';

const branch = (id: string) => sampleDirectory.branches.find((b) => b.id === id) as Branch;
const THALAWATHUGODA = branch('hemas-thalawathugoda');
const WATTALA = branch('hemas-wattala');
const NARAHENPITA = branch('asiri-narahenpita');

/** Invented names only. Written out here, so that a new name in the mock data has to be checked by a person. */
const SYNTHETIC_NAMES = new Set([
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
]);

/** The content without ids and numbers, which always differ between branches. */
const withoutIds = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (key, v: unknown) => (key === 'number' || /id(s)?$/i.test(key) ? undefined : v)));

const clockAt = (ms: number) => {
  const at = new Date(FIXED_NOW.getTime() + ms);
  mockConfig.now = () => at;
};

const parses = (type: string, value: unknown) => {
  const parsed = contracts[type]?.schema.safeParse(value);
  expect({ type, ok: parsed?.success, error: parsed?.error?.message }).toEqual({ type, ok: true, error: undefined });
  expect(parsed?.data).toEqual(value);
};

async function use(b: Branch): Promise<void> {
  await selectBranch(b);
  await signInAs('PATIENT');
}

/** Everything the app can read in the new areas of the selected branch. */
async function readAll(b: Branch) {
  const visits = await mockApi.records.listVisits();
  const prescriptions = await mockApi.records.listPrescriptions();
  const bills = await mockApi.bills.listBills(null);
  const info = await mockApi.hospital.getBranchInfo(b);
  return {
    info,
    labs: info.features.labs ? await mockApi.records.listLabReports() : null,
    orders: info.features.pharmacy ? await mockApi.pharmacy.listOrders() : null,
    visits,
    visitDetails: await Promise.all(visits.items.map((v) => mockApi.records.getVisit(v.id))),
    summary: await mockApi.records.getHealthSummary(),
    prescriptions,
    bills,
    billDetails: await Promise.all(bills.items.map((x) => mockApi.bills.getBill(x.id))),
    notifications: await mockApi.notifications.list(),
    family: await mockApi.family.listLinks(),
    sessions: await mockApi.privacy.listSessions(),
    accessLog: await mockApi.privacy.listAccessLog(),
    consent: await mockApi.privacy.getConsent(),
    requests: await mockApi.privacy.listRequests(),
    readings: await mockApi.tracker.listReadings(null),
  };
}

beforeEach(async () => {
  setupMock();
  resetBranchStoreForTests();
  await AsyncStorage.clear();
  await tokenStore.clear();
});

describe('seeded data of the new areas', () => {
  it('every area has data, and every answer fits its contract', async () => {
    await use(THALAWATHUGODA);
    const all = await readAll(THALAWATHUGODA);
    const lists: [string, unknown[]][] = [
      ['BranchInfo', [all.info]],
      ['VisitSummary', all.visits.items],
      ['VisitDetail', all.visitDetails],
      ['HealthSummary', [all.summary]],
      ['Allergy', all.summary.allergies],
      ['Prescription', all.prescriptions.items],
      ['LabReport', all.labs?.items ?? []],
      ['PharmacyOrder', all.orders?.items ?? []],
      ['BillSummary', all.bills.items],
      ['Bill', all.billDetails],
      ['PatientNotification', all.notifications.items],
      ['FamilyLink', all.family],
      ['DeviceSession', all.sessions],
      ['AccessLogEntry', all.accessLog.items],
      ['Consent', [all.consent]],
      ['PatientRequest', all.requests.items],
      ['HealthReading', all.readings.items],
      ['UnreadCount', [await mockApi.notifications.unreadCount()]],
      ['DoctorToday', [await mockApi.hospital.getDoctorToday(THALAWATHUGODA, 'doc-1')]],
    ];
    for (const [type, items] of lists) {
      expect({ type, any: items.length > 0 }).toEqual({ type, any: true });
      for (const item of items) parses(type, item);
    }
    for (const bill of all.bills.items) expect(bill).not.toHaveProperty('lines');
  });

  it('is the same every time for the same date', async () => {
    await use(THALAWATHUGODA);
    const first = JSON.stringify(await readAll(THALAWATHUGODA));
    resetMockDb(FIXED_NOW);
    await signInAs('PATIENT');
    expect(JSON.stringify(await readAll(THALAWATHUGODA))).toBe(first);
  });

  it('is separate and different for each branch', async () => {
    await use(THALAWATHUGODA);
    const a = await readAll(THALAWATHUGODA);
    await mockApi.tracker.addReading(
      { type: 'PULSE', value: 71, value2: null, unit: 'bpm', takenAt: FIXED_NOW.toISOString(), note: null },
      'key-a',
    );
    await use(WATTALA);
    const b = await readAll(WATTALA);
    await use(NARAHENPITA);
    const c = await readAll(NARAHENPITA);
    const differ = (x: unknown, y: unknown) => expect(withoutIds(x)).not.toEqual(withoutIds(y));
    differ(b.visits.items, a.visits.items);
    differ(b.prescriptions.items, a.prescriptions.items);
    differ(b.bills.items, a.bills.items);
    differ(b.orders?.items, a.orders?.items);
    differ(c.labs?.items, a.labs?.items);
    expect([a.orders, b.orders, a.labs, c.labs].every((list) => (list?.items.length ?? 0) > 0)).toBe(true);
    const labsOfA = new Set(a.labs?.items.map((x) => x.id));
    for (const x of c.labs?.items ?? []) expect(labsOfA.has(x.id)).toBe(false);
    expect(b.info.name).not.toBe(a.info.name);
    expect(b.readings.total).toBe(a.readings.total);
    const idsOfA = new Set(a.bills.items.map((x) => x.id));
    for (const x of b.bills.items) expect(idsOfA.has(x.id)).toBe(false);
  });

  it('uses only synthetic people, phone numbers and no hospital contact that was not given', async () => {
    for (const b of [THALAWATHUGODA, WATTALA, NARAHENPITA]) {
      await use(b);
      const text = JSON.stringify(getV3Db());
      expect(text.length).toBeGreaterThan(1000);
      for (const phone of text.match(/(?:\+94|\b0)[\d ]{8,12}\d\b/g) ?? []) expect(phone).toMatch(/^070 000 \d{4}$/);
      expect(text).not.toMatch(/\b\d{9}[VvXx]\b|\b(19|20)\d{10}\b/);
      for (const mail of text.match(/[\w.]+@[\w.]+/g) ?? []) expect(mail).toMatch(/@example\.com$/);

      const names = [...text.matchAll(/"fullName":"([^"]+)"/g)].map((m) => m[1]);
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) expect({ name, synthetic: SYNTHETIC_NAMES.has(name ?? '') }).toEqual({ name, synthetic: true });

      const info = await mockApi.hospital.getBranchInfo(b);
      expect(info.contact).toEqual({ phone: null, email: null, address: null, emergencyPhone: null });
      expect(info.location).toBeNull();
    }
  });

  it('lists are newest first and come in pages', async () => {
    await use(THALAWATHUGODA);
    const all = await mockApi.records.listVisits({ page: 1, limit: 100 });
    const dates = all.items.map((v) => v.date);
    expect(dates).toEqual([...dates].sort().reverse());
    const second = await mockApi.records.listVisits({ page: 2, limit: 1 });
    expect(second).toEqual({ items: [all.items[1]], page: 2, limit: 1, total: all.total, totalPages: all.total });
  });

  it('a visit that is not signed shows no clinical text, and a lab report that is not released has no values', async () => {
    await use(THALAWATHUGODA);
    const { items } = await mockApi.records.listVisits();
    const open = items.filter((v) => !v.released);
    expect(open.length).toBeGreaterThan(0);
    for (const v of open) {
      const detail = await mockApi.records.getVisit(v.id);
      expect([detail.diagnosis, detail.complaints, detail.findings, detail.vitals]).toEqual([null, null, null, []]);
    }
    const labs = (await mockApi.records.listLabReports()).items.filter((r) => r.status !== 'RELEASED');
    expect(labs.length).toBeGreaterThan(0);
    for (const r of labs) expect([r.results, r.releasedAt, r.comment]).toEqual([[], null, null]);
  });

  it('every linked id of a visit can be opened', async () => {
    await use(THALAWATHUGODA);
    for (const v of (await mockApi.records.listVisits()).items) {
      const d = await mockApi.records.getVisit(v.id);
      for (const id of d.prescriptionIds) expect((await mockApi.records.getPrescription(id)).visitId).toBe(v.id);
      for (const id of d.labReportIds) expect((await mockApi.records.getLabReport(id)).id).toBe(id);
      if (d.billId) expect((await mockApi.bills.getBill(d.billId)).id).toBe(d.billId);
    }
  });

  it('the trend has only released results with the same test and unit, oldest first', async () => {
    await use(THALAWATHUGODA);
    const trend = await mockApi.records.getLabTrend('GLU', 'mg/dL');
    parses('LabTrend', trend);
    expect(trend.points.length).toBeGreaterThan(1);
    const times = trend.points.map((p) => p.at);
    expect(times).toEqual([...times].sort());
    expect((await mockApi.records.getLabTrend('GLU', 'mmol/L')).points).toEqual([]);
  });

  it('the sums of every bill agree', async () => {
    await use(THALAWATHUGODA);
    const statuses = new Set<string>();
    for (const { id } of (await mockApi.bills.listBills(null)).items) {
      const b = await mockApi.bills.getBill(id);
      statuses.add(b.status);
      expect(b.subtotalCents).toBe(b.lines.reduce((sum, l) => sum + l.totalCents, 0));
      expect(b.totalCents).toBe(b.subtotalCents - b.discountCents);
      expect(b.paidCents).toBe(b.payments.reduce((sum, p) => sum + p.amountCents, 0));
      expect(b.balanceCents).toBe(b.status === 'VOID' ? 0 : b.totalCents - b.paidCents);
    }
    expect([...statuses].sort()).toEqual(['PAID', 'PART_PAID', 'UNPAID', 'VOID']);
    expect((await mockApi.bills.listBills('PAID')).items.every((b) => b.status === 'PAID')).toBe(true);
  });
});

describe('only the own data', () => {
  it('needs a sign-in, except for public data', async () => {
    await selectBranch(THALAWATHUGODA);
    await expect(mockApi.records.listVisits()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(mockApi.bills.listBills(null)).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    await expect(mockApi.hospital.getBranchInfo(THALAWATHUGODA)).resolves.toBeTruthy();
  });

  it('an id of another patient is not found', async () => {
    await use(THALAWATHUGODA);
    const bill = (await mockApi.bills.listBills(null)).items[0];
    const other = getDb().patients[1];
    if (!bill || !other) throw new Error('seed is missing');
    getDb().users.push({
      id: 'u-other',
      role: 'PATIENT',
      fullName: other.fullName,
      email: 'other@example.com',
      password: null,
      patientId: other.id,
    });
    const login = await mockApi.auth.login({ email: 'other@example.com', password: 'any-password-1' });
    await tokenStore.save(login, login.user);
    await expect(mockApi.bills.getBill(bill.id)).rejects.toMatchObject({ status: 404 });
    expect((await mockApi.bills.listBills(null)).items.some((b) => b.id === bill.id)).toBe(false);
    expect((await mockApi.bills.listBills(null)).items.every((b) => b.patient.fullName === other.fullName)).toBe(true);
    expect((await mockApi.records.getHealthSummary()).allergies).toEqual([]);
  });

  it('a family request gives the same answer whether or not the person exists', async () => {
    await use(THALAWATHUGODA);
    const person = getDb().patients[2];
    if (!person) throw new Error('seed is missing');
    const real = await mockApi.family.requestLink(
      { patientNumber: person.patientNumber, dateOfBirth: person.dateOfBirth, relationship: 'CHILD' },
      'key-1',
    );
    const none = await mockApi.family.requestLink(
      { patientNumber: 'PT-999999', dateOfBirth: '2001-01-01', relationship: 'CHILD' },
      'key-2',
    );
    expect({ ...real, id: '' }).toEqual({ ...none, id: '' });
    expect(real).toEqual(expect.objectContaining({ patientId: null, fullName: null, status: 'PENDING' }));
  });

  it('consent counts as given until the consent screen exists', async () => {
    await use(THALAWATHUGODA);
    const c = await mockApi.privacy.getConsent();
    expect(c.acceptedVersion).toBe(c.requiredVersion);
  });

  it('a copy of the data needs the password again, a correction does not', async () => {
    await use(THALAWATHUGODA);
    await expect(mockApi.privacy.createRequest({ type: 'DATA_COPY' }, 'key-1')).rejects.toMatchObject({ reason: 'REAUTH_REQUIRED' });
    const { reauthToken } = await mockApi.privacy.reauth('any-password-1');
    parses('PatientRequest', await mockApi.privacy.createRequest({ type: 'DATA_COPY' }, 'key-2', reauthToken));
    parses('PatientRequest', await mockApi.privacy.createRequest({ type: 'CORRECTION', message: 'Sample text' }, 'key-3'));
  });

  it('the visit pass works only on the visit day before check-in, and holds no personal data', async () => {
    await use(THALAWATHUGODA);
    const [, future] = await mockApi.patient.listAppointments('upcoming');
    if (!future) throw new Error('seed is missing');
    await expect(mockApi.hospital.getVisitPass(future.id)).rejects.toMatchObject({ reason: 'PASS_NOT_AVAILABLE' });
    mockConfig.now = () => new Date(`${future.date}T07:00:00+05:30`);
    const pass = await mockApi.hospital.getVisitPass(future.id);
    parses('VisitPass', pass);
    const me = await mockApi.patient.getProfile();
    for (const secret of [me.fullName, me.patientNumber, me.dateOfBirth]) expect(JSON.stringify(pass)).not.toContain(secret);
  });
});

describe('events of the demo day', () => {
  it('a completed visit makes one visit record and one unpaid bill by itself', async () => {
    await use(THALAWATHUGODA);
    const before = await mockApi.bills.listBills(null);
    const visitsBefore = (await mockApi.records.listVisits()).total;
    mockConfig.autoAdvanceMs = 20_000;
    for (let step = 1; step <= 20; step += 1) {
      clockAt(step * 20_000);
      await mockApi.queue.getMyQueue();
    }
    const after = await mockApi.bills.listBills(null);
    expect(after.total).toBe(before.total + 1);
    const bill = after.items[0];
    expect(bill).toEqual(expect.objectContaining({ kind: 'CONSULTATION', status: 'UNPAID' }));
    expect((await mockApi.bills.listBills(null)).total).toBe(after.total);
    const visits = await mockApi.records.listVisits();
    expect(visits.total).toBe(visitsBefore + 1);
    expect(visits.items[0]).toEqual(expect.objectContaining({ date: '2026-12-10', released: false, diagnosis: null }));
    expect((await mockApi.notifications.list()).items[0]?.target).toEqual({ screen: 'bill', id: bill?.id });
  });

  it('an order is accepted, gets its price and becomes ready after a while, and then has a bill', async () => {
    await use(THALAWATHUGODA);
    const rx = (await mockApi.records.listPrescriptions()).items.find((p) => p.pharmacyOrderId === null);
    if (!rx) throw new Error('seed needs a prescription without an order');
    const order = await mockApi.pharmacy.createOrder({ prescriptionId: rx.id, kind: 'NEW' }, 'key-1');
    parses('PharmacyOrder', order);
    expect(order).toEqual(expect.objectContaining({ status: 'SUBMITTED', totalCents: null, billId: null, canCancel: true }));
    // The same key gives the same order; another key for the same prescription is refused.
    expect((await mockApi.pharmacy.createOrder({ prescriptionId: rx.id, kind: 'NEW' }, 'key-1')).id).toBe(order.id);
    await expect(mockApi.pharmacy.createOrder({ prescriptionId: rx.id, kind: 'NEW' }, 'key-2')).rejects.toMatchObject({
      reason: 'ORDER_EXISTS',
    });

    clockAt(mockConfig.orderStepMs);
    expect((await mockApi.pharmacy.getOrder(order.id)).status).toBe('ACCEPTED');
    clockAt(mockConfig.orderStepMs * 2);
    const ready = await mockApi.pharmacy.getOrder(order.id);
    parses('PharmacyOrder', ready);
    expect(ready.history.map((h) => h.status)).toEqual(['SUBMITTED', 'ACCEPTED', 'READY']);
    expect(ready.canCancel).toBe(false);
    const bill = await mockApi.bills.getBill(ready.billId ?? '');
    expect(bill).toEqual(
      expect.objectContaining({ kind: 'PHARMACY', status: 'UNPAID', pharmacyOrderId: order.id, totalCents: ready.totalCents }),
    );
    expect(ready.totalCents).toBe(ready.items.reduce((sum, i) => sum + (i.lineTotalCents ?? 0), 0));
    await expect(mockApi.pharmacy.cancelOrder(order.id)).rejects.toMatchObject({ reason: 'ORDER_NOT_CANCELLABLE' });
    clockAt(mockConfig.orderStepMs * 50);
    expect((await mockApi.pharmacy.getOrder(order.id)).status).toBe('READY');
  });

  it('a cancelled order stays cancelled and makes no bill', async () => {
    await use(THALAWATHUGODA);
    const rx = (await mockApi.records.listPrescriptions()).items.find((p) => p.pharmacyOrderId === null);
    const order = await mockApi.pharmacy.createOrder({ prescriptionId: rx?.id ?? '', kind: 'NEW' }, 'key-1');
    await mockApi.pharmacy.cancelOrder(order.id);
    clockAt(mockConfig.orderStepMs * 5);
    expect(await mockApi.pharmacy.getOrder(order.id)).toEqual(expect.objectContaining({ status: 'CANCELLED', billId: null }));
  });

  it('readings can be added, changed and deleted, and impossible values are refused', async () => {
    await use(THALAWATHUGODA);
    const input = { type: 'PULSE', value: 71, value2: null, unit: 'bpm', takenAt: FIXED_NOW.toISOString(), note: null } as const;
    const r = await mockApi.tracker.addReading(input, 'key-1');
    parses('HealthReading', r);
    expect((await mockApi.tracker.updateReading(r.id, { ...input, value: 75 })).value).toBe(75);
    await expect(mockApi.tracker.addReading({ ...input, value: 5 }, 'key-2')).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await mockApi.tracker.deleteReading(r.id);
    expect((await mockApi.tracker.listReadings('PULSE')).items.some((x) => x.id === r.id)).toBe(false);
  });

  it('a second try with the same key does not make a second item', async () => {
    await use(THALAWATHUGODA);
    const reading = { type: 'PULSE', value: 71, value2: null, unit: 'bpm', takenAt: FIXED_NOW.toISOString(), note: null } as const;
    const family = { patientNumber: 'PT-999999', dateOfBirth: '2001-01-01', relationship: 'CHILD' } as const;
    const correction = { type: 'CORRECTION', message: 'Sample text' } as const;
    const tries: [() => Promise<{ id: string }>, () => Promise<number>][] = [
      [() => mockApi.tracker.addReading(reading, 'same'), async () => (await mockApi.tracker.listReadings(null)).total],
      [() => mockApi.family.requestLink(family, 'same'), async () => (await mockApi.family.listLinks()).length],
      [() => mockApi.privacy.createRequest(correction, 'same'), async () => (await mockApi.privacy.listRequests()).total],
    ];
    for (const [create, count] of tries) {
      const before = await count();
      const first = await create();
      expect((await create()).id).toBe(first.id);
      expect(await count()).toBe(before + 1);
    }
  });

  it('reading notifications lowers the unread count', async () => {
    await use(THALAWATHUGODA);
    const before = await mockApi.notifications.unreadCount();
    expect(before.count).toBeGreaterThan(0);
    const unread = (await mockApi.notifications.list()).items.find((n) => n.readAt === null);
    await mockApi.notifications.markRead(unread?.id ?? '');
    expect((await mockApi.notifications.unreadCount()).count).toBe(before.count - 1);
    await mockApi.notifications.markAllRead();
    expect((await mockApi.notifications.unreadCount()).count).toBe(0);
  });
});

describe('what a branch does not offer', () => {
  it('each feature is off in at least one sample branch, and the demo server refuses it there', async () => {
    await use(WATTALA);
    expect((await mockApi.hospital.getBranchInfo(WATTALA)).features.labs).toBe(false);
    await expect(mockApi.records.listLabReports()).rejects.toMatchObject({ status: 403, reason: 'FEATURE_OFF' });
    for (const v of (await mockApi.records.listVisits()).items) expect((await mockApi.records.getVisit(v.id)).labReportIds).toEqual([]);

    await use(NARAHENPITA);
    expect((await mockApi.hospital.getBranchInfo(NARAHENPITA)).features.pharmacy).toBe(false);
    await expect(mockApi.pharmacy.listOrders()).rejects.toMatchObject({ status: 403, reason: 'FEATURE_OFF' });
    expect((await mockApi.bills.listBills(null)).items.filter((b) => b.kind === 'PHARMACY')).toEqual([]);
    expect((await mockApi.records.listPrescriptions()).items.every((p) => p.pharmacyOrderId === null)).toBe(true);
  });

  it('online payment and delivery are off everywhere', async () => {
    for (const b of [THALAWATHUGODA, WATTALA, NARAHENPITA]) {
      const { features } = await mockApi.hospital.getBranchInfo(b);
      expect([features.onlinePayment, features.delivery]).toEqual([false, false]);
    }
  });

  it('the day of a doctor who is not working says so', async () => {
    const off = getDb(THALAWATHUGODA.id).doctors.find((d) => !d.workDays.includes(4));
    const today = await mockApi.hospital.getDoctorToday(THALAWATHUGODA, off?.id ?? '');
    parses('DoctorToday', today);
    expect(today).toEqual(
      expect.objectContaining({ session: 'NOT_WORKING', startsAt: null, endsAt: null, nowServing: null, waitingCount: 0 }),
    );
    expect(addDays(today.date, 0)).toBe('2026-12-10');
  });
});
