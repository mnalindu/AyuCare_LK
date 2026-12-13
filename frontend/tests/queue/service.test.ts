import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { appointmentBoundary, appointmentStore } from '@/lib/demo/appointments';
import { getQueue, getEligibleAppointments, checkInPatient, callNextPatient, updateQueueStatus, queueStore, filterQueue, getEstimatedWaitingTime } from '@/features/queue/services/mock-service';
import { queueSummary } from '@/features/queue/selectors';
describe('Queue mock service', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-10T02:00:00Z')); });
  afterEach(() => vi.useRealTimers());
  it('seeds only synthetic records and links the shared appointment boundary', async () => {
    const entries = await getQueue(); expect(entries).toHaveLength(3);
    expect(entries.every(q => q.patientId.startsWith('DEMO-PT-'))).toBe(true);
    expect(appointmentBoundary.find(entries[0].appointmentId)?.queueEntryId).toBe(entries[0].queueEntryId);
  });
  it('checks in confirmed appointments and prevents duplicate or mismatched check-in', async () => {
    const eligible = await getEligibleAppointments('Patient 04'); expect(eligible).toHaveLength(1);
    const a = eligible[0]; const input = { appointmentId: a.appointmentId, patientId: a.patientId };
    await expect(checkInPatient({ ...input, patientId: 'DEMO-PT-012' })).rejects.toThrow(/do not match/);
    const entry = await checkInPatient(input); expect(entry.queueNumber).toBe('A-004');
    await expect(checkInPatient(input)).rejects.toThrow(/already checked in/);
    expect(await getEligibleAppointments('Patient 04')).toEqual([]);
    await expect(checkInPatient({ appointmentId: 'DEMO-APT-006', patientId: 'DEMO-PT-006' })).rejects.toThrow(/confirmed appointments/);
    await expect(checkInPatient({ appointmentId: 'DEMO-APT-009', patientId: 'DEMO-PT-009' })).rejects.toThrow(/for today/);
  });
  it('calls FIFO, prevents conflicting consultations and completes the shared appointment', async () => {
    const first = await callNextPatient('DEMO-DR-01'); expect(first.queueNumber).toBe('A-001');
    await expect(callNextPatient('DEMO-DR-01')).rejects.toThrow(/current patient/);
    await expect(updateQueueStatus('DEMO-Q-3', 'CALLED')).rejects.toThrow(/already has/);
    await updateQueueStatus(first.queueEntryId, 'IN_CONSULTATION');
    await expect(updateQueueStatus(first.queueEntryId, 'WAITING')).rejects.toThrow(/Invalid transition/);
    await updateQueueStatus(first.queueEntryId, 'COMPLETED');
    expect(appointmentBoundary.find(first.appointmentId)?.appointmentStatus).toBe('COMPLETED');
    expect((await callNextPatient('DEMO-DR-01')).queueNumber).toBe('A-003');
    expect((await callNextPatient('DEMO-DR-02')).queueNumber).toBe('A-002');
  });
  it('requeues skipped patients at the tail even with identical timestamps', async () => {
    await updateQueueStatus('DEMO-Q-1', 'SKIPPED'); await updateQueueStatus('DEMO-Q-1', 'WAITING');
    expect((await callNextPatient('DEMO-DR-01')).queueNumber).toBe('A-003');
    await expect(updateQueueStatus('DEMO-Q-3', 'CALLED')).rejects.toThrow(/Invalid transition/);
  });
  it('retains cancelled queue records and releases appointment links', async () => {
    await getQueue(); await updateQueueStatus('DEMO-Q-1', 'CANCELLED');
    expect(queueStore.read().find(q => q.queueEntryId === 'DEMO-Q-1')?.queueStatus).toBe('CANCELLED');
    expect(appointmentBoundary.find('DEMO-APT-001')?.queueEntryId).toBeUndefined();
    expect((await getEligibleAppointments()).some(a => a.appointmentId === 'DEMO-APT-001')).toBe(true);
    await expect(updateQueueStatus('DEMO-Q-1', 'WAITING')).rejects.toThrow(/Invalid transition/);
  });
  it('filters queue numbers, patient/doctor names and status', async () => {
    const entries = await getQueue();
    expect(filterQueue(entries, { search: 'a-001' })).toHaveLength(1);
    expect(filterQueue(entries, { search: 'Patient 03', status: 'WAITING' })).toHaveLength(1);
    expect(filterQueue(entries, { doctorId: 'DEMO-DR-02' })).toHaveLength(1);
    expect(filterQueue(entries, { search: 'missing' })).toEqual([]);
  });
  it('rolls back appointment changes if queue persistence fails', async () => {
    const a = (await getEligibleAppointments())[0]; const before = appointmentStore.read();
    const set = localStorage.setItem.bind(localStorage);
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => { if (key === queueStore.key) throw new Error('quota'); set(key, value); });
    await expect(checkInPatient({ appointmentId: a.appointmentId, patientId: a.patientId })).rejects.toThrow(/Could not save/);
    expect(appointmentStore.read()).toEqual(before); spy.mockRestore();
  });
  it('recalculates positions, estimates and progress after consultation changes', async () => {
    await getQueue();
    expect(await getEstimatedWaitingTime('DEMO-Q-3')).toMatchObject({ position: 2, estimatedMinutes: 15, isEstimate: true });
    await callNextPatient('DEMO-DR-01');
    await updateQueueStatus('DEMO-Q-1', 'IN_CONSULTATION');
    vi.advanceTimersByTime(5 * 60000);
    expect(await getEstimatedWaitingTime('DEMO-Q-3')).toMatchObject({ position: 1, estimatedMinutes: 10 });
    await updateQueueStatus('DEMO-Q-1', 'COMPLETED');
    expect(await getEstimatedWaitingTime('DEMO-Q-3')).toMatchObject({ position: 1, estimatedMinutes: 0 });
    expect(queueSummary(await getQueue())).toMatchObject({ completed: 1, progress: 33 });
  });
  it('excludes another appointment for a patient who is already waiting', async () => {
    await getQueue(); const original = appointmentBoundary.find('DEMO-APT-001')!;
    appointmentStore.update(records => ({ value: [...records, { ...original, appointmentId: 'DEMO-APT-SECOND', queueEntryId: undefined, appointmentTime: '16:00' }], result: null }));
    expect(await getEligibleAppointments('DEMO-APT-SECOND')).toEqual([]);
  });
  it('combines trimmed, case-insensitive search with doctor, status and date filters', async () => {
    const entries = await getQueue();
    const filters = { search: '  dEmO pAtIeNt 03  ', doctorId: 'DEMO-DR-01', status: 'WAITING', date: '2026-12-10' };
    expect(filterQueue(entries, filters).map(q => q.queueNumber)).toEqual(['A-003']);
    expect(filterQueue(entries, { ...filters, doctorId: 'DEMO-DR-02' })).toEqual([]);
    expect(filterQueue(entries, { ...filters, status: 'COMPLETED' })).toEqual([]);
    expect(filterQueue(entries, { ...filters, date: '2026-12-09' })).toEqual([]);
    expect(filterQueue(entries, { search: '   ' })).toHaveLength(3);
    expect(await getEligibleAppointments('  dEmO pAtIeNt 04  ')).toHaveLength(1);
  });
  it('sorts appointment and check-in times without mutating the supplied records', async () => {
    const entries = (await getQueue()).map((q, i) => ({ ...q, appointmentTime: ['11:00', '09:00', '10:00'][i], checkedInAt: `2026-12-10T02:0${2 - i}:00Z` }));
    expect(filterQueue(entries, { sort: 'appointment' }).map(q => q.queueNumber)).toEqual(['A-002', 'A-003', 'A-001']);
    expect(filterQueue(entries, { sort: 'checkIn' }).map(q => q.queueNumber)).toEqual(['A-003', 'A-002', 'A-001']);
    expect(entries.map(q => q.queueNumber)).toEqual(['A-001', 'A-002', 'A-003']);
  });
  it('rejects direct check-in of another appointment for an already active patient', async () => {
    await getQueue();
    const original = appointmentBoundary.find('DEMO-APT-001')!;
    appointmentStore.write([...appointmentStore.read(), { ...original, appointmentId: 'DEMO-APT-SECOND', queueEntryId: undefined }]);
    const before = queueStore.read();
    await expect(checkInPatient({ appointmentId: 'DEMO-APT-SECOND', patientId: original.patientId })).rejects.toThrow(/active queue entry/);
    expect(queueStore.read()).toEqual(before);
  });
  it('rejects unavailable doctors at eligibility, check-in and call-next boundaries', async () => {
    const a = (await getEligibleAppointments())[0];
    appointmentBoundary.update(a.appointmentId, record => ({ ...record, doctorId: 'DEMO-DR-03' }));
    expect(await getEligibleAppointments(a.appointmentId)).toEqual([]);
    await expect(checkInPatient({ appointmentId: a.appointmentId, patientId: a.patientId })).rejects.toThrow(/doctor is unavailable/);
    await expect(callNextPatient('DEMO-DR-03')).rejects.toThrow(/available doctor/);
  });
  it('retains historical queues while rejecting status writes after the clinic date changes', async () => {
    const before = await getQueue(); const appointments = appointmentStore.read();
    vi.setSystemTime(new Date('2026-12-11T02:00:00Z'));
    expect(await getQueue()).toEqual([]);
    expect(await getQueue({ date: '2026-12-10' })).toEqual(before);
    await expect(updateQueueStatus('DEMO-Q-1', 'CANCELLED')).rejects.toThrow(/Historical queue/);
    await expect(callNextPatient('DEMO-DR-01')).rejects.toThrow(/No waiting patients/);
    expect(queueStore.read()).toEqual(before);
    expect(appointmentStore.read()).toEqual(appointments);
  });
  it.each(['2026-12-12', '2026-12-14'])('seeds and checks in on working date %s', async date => {
    vi.setSystemTime(new Date(`${date}T02:00:00Z`));
    expect(await getQueue()).toHaveLength(3);
    const a = (await getEligibleAppointments('Patient 04'))[0];
    expect(await checkInPatient({ appointmentId: a.appointmentId, patientId: a.patientId })).toMatchObject({ queueDate: date, queueNumber: 'A-004' });
  });
  it('keeps estimates positive for an overrun and excludes cancellations from completion progress', async () => {
    await callNextPatient('DEMO-DR-01');
    await updateQueueStatus('DEMO-Q-1', 'IN_CONSULTATION');
    vi.advanceTimersByTime(60 * 60000);
    expect(await getEstimatedWaitingTime('DEMO-Q-3')).toMatchObject({ position: 1, estimatedMinutes: 1 });
    await updateQueueStatus('DEMO-Q-1', 'COMPLETED');
    await updateQueueStatus('DEMO-Q-2', 'CANCELLED');
    expect(queueSummary(await getQueue())).toMatchObject({ completed: 1, cancelled: 1, progress: 50 });
    await updateQueueStatus('DEMO-Q-3', 'CANCELLED');
    expect(queueSummary(await getQueue()).progress).toBe(100);
  });
});
