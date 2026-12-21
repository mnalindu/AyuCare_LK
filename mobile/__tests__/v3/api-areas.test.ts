jest.mock('@/config', () => ({
  ...jest.requireActual<typeof import('@/config')>('@/config'),
  USE_MOCK: false,
}));

import { api } from '@/api';
import { sampleDirectory } from '@/config/directory.sample';
import { resetBranchStoreForTests, selectBranch } from '@/session/branch';
import { tokenStore } from '@/session/tokenStore';
import type { Branch } from '@/types';

import { contracts } from '../fixtures';

const BRANCH = sampleDirectory.branches[0] as Branch;
const BASE = BRANCH.apiBaseUrl;
const fixture = (name: string) => contracts[name]?.fixture;
const page = (name: string) => ({ items: [fixture(name)], page: 1, limit: 20, total: 1, totalPages: 1 });

type Seen = { method: string; path: string; body: unknown; headers: Record<string, string> };
let seen: Seen[] = [];
let answer: { status: number; body: unknown } = { status: 200, body: null };

beforeEach(async () => {
  resetBranchStoreForTests();
  await selectBranch(BRANCH);
  await tokenStore.save({ accessToken: 'tok', refreshToken: 'ref' }, { id: 'u', role: 'PATIENT', fullName: 'Sample Patient' });
  seen = [];
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    seen.push({
      method: init?.method ?? 'GET',
      path: String(input).replace(BASE, ''),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      headers: init?.headers as Record<string, string>,
    });
    return new Response(answer.status === 204 ? null : JSON.stringify(answer.body), { status: answer.status });
  });
});

afterEach(() => jest.restoreAllMocks());

async function call(run: () => Promise<unknown>, body: unknown, status = 200): Promise<{ result: unknown; request: Seen }> {
  answer = { status, body };
  const result = await run();
  const request = seen[0];
  if (!request) throw new Error('no request was sent');
  return { result, request };
}

describe('real adapters of the new areas follow API_CONTRACT.md', () => {
  const reads: [string, () => Promise<unknown>, string, unknown][] = [
    ['branch info', () => api.hospital.getBranchInfo(BRANCH), '/public/branch', fixture('BranchInfo')],
    ['doctor today', () => api.hospital.getDoctorToday(BRANCH, 'd/1'), '/public/doctors/d%2F1/today', fixture('DoctorToday')],
    ['visit pass', () => api.hospital.getVisitPass('apt-1'), '/me/appointments/apt-1/pass', fixture('VisitPass')],
    ['visits', () => api.records.listVisits({ page: 2, limit: 5 }), '/me/visits?page=2&limit=5', page('VisitSummary')],
    ['visit', () => api.records.getVisit('v1'), '/me/visits/v1', fixture('VisitDetail')],
    ['health summary', () => api.records.getHealthSummary(), '/me/health-summary', fixture('HealthSummary')],
    ['prescriptions', () => api.records.listPrescriptions(), '/me/prescriptions?page=1&limit=20', page('Prescription')],
    ['prescription', () => api.records.getPrescription('r1'), '/me/prescriptions/r1', fixture('Prescription')],
    ['labs', () => api.records.listLabReports(), '/me/labs?page=1&limit=20', page('LabReport')],
    ['lab', () => api.records.getLabReport('l1'), '/me/labs/l1', fixture('LabReport')],
    ['lab trend', () => api.records.getLabTrend('GLU', 'mg/dL'), '/me/labs/trend?testCode=GLU&unit=mg%2FdL', fixture('LabTrend')],
    ['orders', () => api.pharmacy.listOrders(), '/me/pharmacy/orders?page=1&limit=20', page('PharmacyOrder')],
    ['order', () => api.pharmacy.getOrder('o1'), '/me/pharmacy/orders/o1', fixture('PharmacyOrder')],
    ['bills', () => api.bills.listBills('UNPAID'), '/me/bills?status=UNPAID&page=1&limit=20', page('BillSummary')],
    ['all bills', () => api.bills.listBills(null), '/me/bills?page=1&limit=20', page('BillSummary')],
    ['bill', () => api.bills.getBill('b1'), '/me/bills/b1', fixture('Bill')],
    ['notifications', () => api.notifications.list(), '/me/notifications?page=1&limit=20', page('PatientNotification')],
    ['unread count', () => api.notifications.unreadCount(), '/me/notifications/unread-count', fixture('UnreadCount')],
    ['family', () => api.family.listLinks(), '/me/family', [fixture('FamilyLink')]],
    ['sessions', () => api.privacy.listSessions(), '/me/sessions', [fixture('DeviceSession')]],
    ['access log', () => api.privacy.listAccessLog(), '/me/access-log?page=1&limit=20', page('AccessLogEntry')],
    ['consent', () => api.privacy.getConsent(), '/me/consent', fixture('Consent')],
    ['requests', () => api.privacy.listRequests(), '/me/requests?page=1&limit=20', page('PatientRequest')],
    ['readings', () => api.tracker.listReadings('PULSE'), '/me/readings?type=PULSE&page=1&limit=20', page('HealthReading')],
  ];

  it.each(reads)('%s', async (_name, run, path, body) => {
    const { result, request } = await call(run, body);
    expect(request).toEqual(expect.objectContaining({ method: 'GET', path }));
    expect(result).toEqual(body);
  });

  it('public data is asked for without the token', async () => {
    const { request } = await call(() => api.hospital.getBranchInfo(BRANCH), fixture('BranchInfo'));
    expect(request.headers.Authorization).toBeUndefined();
  });

  it('an answer that does not fit the contract is refused', async () => {
    await expect(call(() => api.bills.getBill('b1'), { ...(fixture('Bill') as object), totalCents: 10.5 })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  const reading = { type: 'PULSE', value: 70, value2: null, unit: 'bpm', takenAt: '2026-12-10T07:00:00+05:30', note: null } as const;
  const family = { patientNumber: 'PT-000002', dateOfBirth: '2015-01-01', relationship: 'CHILD' } as const;
  const push = { expoPushToken: 'ExponentPushToken[x]', platform: 'android' } as const;
  const writes: [string, () => Promise<unknown>, string, string, unknown, unknown][] = [
    ['feedback', () => api.hospital.sendFeedback('a1', { rating: 5 }), 'POST', '/me/appointments/a1/feedback', { rating: 5 }, null],
    ['cancel order', () => api.pharmacy.cancelOrder('o1'), 'POST', '/me/pharmacy/orders/o1/cancel', {}, fixture('PharmacyOrder')],
    ['read one', () => api.notifications.markRead('n1'), 'POST', '/me/notifications/n1/read', undefined, null],
    ['read all', () => api.notifications.markAllRead(), 'POST', '/me/notifications/read-all', undefined, null],
    ['push on', () => api.notifications.registerPush(push), 'PUT', '/me/devices/push', push, null],
    ['push off', () => api.notifications.removePush(), 'DELETE', '/me/devices/push', undefined, null],
    ['add family', () => api.family.requestLink(family, 'key-1'), 'POST', '/me/family', family, fixture('FamilyLink')],
    ['remove family', () => api.family.removeLink('f1'), 'DELETE', '/me/family/f1', undefined, null],
    ['end session', () => api.privacy.endSession('s1'), 'DELETE', '/me/sessions/s1', undefined, null],
    ['end others', () => api.privacy.endOtherSessions(), 'POST', '/me/sessions/revoke-others', undefined, null],
    ['give consent', () => api.privacy.giveConsent('v1'), 'POST', '/me/consent', { version: 'v1' }, fixture('Consent')],
    ['withdraw consent', () => api.privacy.withdrawConsent(), 'DELETE', '/me/consent', undefined, null],
    [
      'password again',
      () => api.privacy.reauth('pw-value-1'),
      'POST',
      '/auth/patient/reauth',
      { password: 'pw-value-1' },
      fixture('ReauthResult'),
    ],
    ['add reading', () => api.tracker.addReading(reading, 'key-1'), 'POST', '/me/readings', reading, fixture('HealthReading')],
    ['change reading', () => api.tracker.updateReading('r1', reading), 'PATCH', '/me/readings/r1', reading, fixture('HealthReading')],
    ['delete reading', () => api.tracker.deleteReading('r1'), 'DELETE', '/me/readings/r1', undefined, null],
  ];

  it.each(writes)('%s', async (_name, run, method, path, body, reply) => {
    const { request } = await call(run, reply, reply === null ? 204 : 200);
    expect(request).toEqual(expect.objectContaining({ method, path, body }));
    expect(request.headers.Authorization).toBe('Bearer tok');
  });

  it.each<[string, () => Promise<unknown>, unknown]>([
    ['family request', () => api.family.requestLink(family, 'key-1'), fixture('FamilyLink')],
    ['reading', () => api.tracker.addReading(reading, 'key-1'), fixture('HealthReading')],
    ['privacy request', () => api.privacy.createRequest({ type: 'CORRECTION', message: 'Sample' }, 'key-1'), fixture('PatientRequest')],
  ])('a new %s carries the idempotency key', async (_name, run, reply) => {
    const { request } = await call(run, reply);
    expect(request.headers['Idempotency-Key']).toBe('key-1');
  });

  it('a new order carries the idempotency key, so a repeated tap makes one order', async () => {
    const input = { prescriptionId: 'r1', kind: 'NEW' } as const;
    const { request } = await call(() => api.pharmacy.createOrder(input, 'key-1'), fixture('PharmacyOrder'));
    expect(request).toEqual(expect.objectContaining({ method: 'POST', path: '/me/pharmacy/orders', body: input }));
    expect(request.headers['Idempotency-Key']).toBe('key-1');
  });

  it('closing the account carries the proof of the password, a correction does not need it', async () => {
    const close = await call(() => api.privacy.createRequest({ type: 'CLOSE_ACCOUNT' }, 'key-1', 'proof'), fixture('PatientRequest'));
    expect(close.request.headers['X-Reauth']).toBe('proof');
    expect(close.request.body).toEqual({ type: 'CLOSE_ACCOUNT' });
    seen = [];
    const fix = await call(() => api.privacy.createRequest({ type: 'CORRECTION', message: 'Sample' }, 'key-2'), fixture('PatientRequest'));
    expect(fix.request.headers['X-Reauth']).toBeUndefined();
  });
});
