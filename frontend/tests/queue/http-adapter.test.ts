import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/lib/api/http-client';
import { createQueueHttpAdapter } from '@/features/queue/services/http-adapter';
import type { QueueEntry, QueueService } from '@/features/queue/types';

const entry: QueueEntry = {
  queueEntryId: 'DEMO-Q-HTTP', appointmentId: 'DEMO-APT-HTTP', patientId: 'DEMO-PT-HTTP', doctorId: 'DEMO-DR-01',
  appointmentDate: '2026-12-10', appointmentTime: '09:00', queueDate: '2026-12-10', queueNumber: 'A-001',
  queueStatus: 'WAITING', checkedInAt: '2026-12-10T02:00:00Z', queueOrderAt: '2026-12-10T02:00:00Z', updatedAt: '2026-12-10T02:00:00Z',
};
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => { fetchMock.mockReset(); vi.stubGlobal('fetch', fetchMock); });
afterEach(() => vi.unstubAllGlobals());

describe('Queue HTTP adapter proposed contract', () => {
  const cases: { name: string; call: (service: QueueService) => Promise<unknown>; path: string; method?: string; body?: unknown; response: unknown }[] = [
    { name: 'queue list', call: s => s.getQueue({ date: '2026-12-10', search: ' Demo + Patient ', doctorId: '', status: 'WAITING', sort: 'checkIn' }), path: '/queue?date=2026-12-10&search=+Demo+%2B+Patient+&status=WAITING&sort=checkIn', response: [entry] },
    { name: 'queue entry', call: s => s.getQueueEntry('DEMO/Q #1'), path: '/queue/DEMO%2FQ%20%231', response: entry },
    { name: 'eligible appointments', call: s => s.getEligibleAppointments('Demo + Patient'), path: '/queue/eligible-appointments?search=Demo%20%2B%20Patient', response: [] },
    { name: 'check-in', call: s => s.checkInPatient({ appointmentId: entry.appointmentId, patientId: entry.patientId }), path: '/queue/check-in', method: 'POST', body: { appointmentId: entry.appointmentId, patientId: entry.patientId }, response: entry },
    { name: 'call next', call: s => s.callNextPatient(entry.doctorId), path: '/queue/call-next', method: 'POST', body: { doctorId: entry.doctorId }, response: { ...entry, queueStatus: 'CALLED' } },
    { name: 'status update', call: s => s.updateQueueStatus('DEMO/Q #1', 'SKIPPED'), path: '/queue/DEMO%2FQ%20%231/status', method: 'PATCH', body: { queueStatus: 'SKIPPED' }, response: { ...entry, queueStatus: 'SKIPPED' } },
    { name: 'estimate', call: s => s.getEstimatedWaitingTime('DEMO/Q #1'), path: '/queue/DEMO%2FQ%20%231/estimate', response: { queueEntryId: entry.queueEntryId, position: 1, estimatedMinutes: 0, isEstimate: true } },
    { name: 'waiting room', call: s => s.getWaitingRoomDisplay(), path: '/queue/waiting-room', response: { date: '2026-12-10', current: [], upcoming: [], progress: 0, waiting: 0, completed: 0, updatedAt: entry.updatedAt } },
  ];
  it.each(cases)('sends the $name request and returns the server response', async test => {
    fetchMock.mockResolvedValue(Response.json(test.response));
    expect(await test.call(createQueueHttpAdapter('/api/queue-review'))).toEqual(test.response);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(`/api/queue-review${test.path}`);
    expect(options?.method ?? 'GET').toBe(test.method ?? 'GET');
    if (test.body) {
      expect(JSON.parse(options?.body as string)).toEqual(test.body);
      expect(new Headers(options?.headers).get('Content-Type')).toBe('application/json');
    } else expect(options?.body).toBeUndefined();
  });
  it.each([401, 403, 404, 409, 503])('propagates HTTP %s without returning synthetic success', async status => {
    fetchMock.mockResolvedValue(Response.json({ message: ['Synthetic rejection', 'Retry after correction'] }, { status }));
    const request = createQueueHttpAdapter().callNextPatient('DEMO-DR-01');
    await expect(request).rejects.toBeInstanceOf(ApiClientError);
    await expect(request).rejects.toMatchObject({ statusCode: status, message: 'Synthetic rejection, Retry after correction' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('surfaces non-JSON service errors', async () => {
    fetchMock.mockResolvedValue(new Response('Synthetic service unavailable', { status: 503 }));
    await expect(createQueueHttpAdapter().getQueue()).rejects.toMatchObject({ statusCode: 503, message: 'Synthetic service unavailable' });
  });
  it('propagates network failures without retries or mock fallback', async () => {
    const error = new TypeError('Synthetic network failure');
    fetchMock.mockRejectedValue(error);
    await expect(createQueueHttpAdapter().getWaitingRoomDisplay()).rejects.toBe(error);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
