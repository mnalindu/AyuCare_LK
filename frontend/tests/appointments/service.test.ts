import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { appointmentStore } from '@/lib/demo/appointments';
import { createAppointment, getAppointments, getAvailableTimeSlots, getDoctorSchedule, rescheduleAppointment, cancelAppointment, confirmAppointment } from '@/features/appointments/services/mock-service';
const input = { patientId: 'DEMO-PT-011', doctorId: 'DEMO-DR-01', appointmentDate: '2026-12-11', appointmentTime: '08:00', consultationType: 'General consultation', reason: 'Synthetic test visit' };
describe('Appointment service', () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-10T02:00:00Z')); });
  afterEach(() => vi.useRealTimers());
  it('books pending, persists and confirms a synthetic appointment', async () => {
    const a = await createAppointment(input);
    expect(a.appointmentStatus).toBe('PENDING');
    expect((await getAppointments()).some(record => record.appointmentId === a.appointmentId)).toBe(true);
    expect((await confirmAppointment(a.appointmentId)).appointmentStatus).toBe('CONFIRMED');
    await expect(confirmAppointment(a.appointmentId)).rejects.toThrow(/Only pending/);
  });
  it('rejects invalid fields, impossible dates, past times, unavailable doctors and conflicts', async () => {
    for (const change of [{ patientId: '' }, { patientId: 'unknown' }, { appointmentDate: '2026-02-30' }, { appointmentDate: '2026-12-09' }, { doctorId: 'DEMO-DR-03' }, { appointmentTime: '12:00' }, { appointmentTime: '25:00' }, { reason: 'x' }]) await expect(createAppointment({ ...input, ...change })).rejects.toThrow();
    await createAppointment(input);
    await expect(createAppointment({ ...input, patientId: 'DEMO-PT-012' })).rejects.toThrow(/unavailable/);
  });
  it('releases old slots on reschedule and retains cancelled records', async () => {
    const a = await createAppointment(input);
    expect((await getAvailableTimeSlots(input.doctorId, input.appointmentDate)).some(s => s.time === '08:00')).toBe(false);
    await rescheduleAppointment({ appointmentId: a.appointmentId, appointmentDate: input.appointmentDate, appointmentTime: '08:30' });
    expect((await getAvailableTimeSlots(input.doctorId, input.appointmentDate)).some(s => s.time === '08:00')).toBe(true);
    await cancelAppointment({ appointmentId: a.appointmentId, reason: 'Synthetic cancellation' });
    expect(appointmentStore.read().find(x => x.appointmentId === a.appointmentId)?.appointmentStatus).toBe('CANCELLED');
    expect((await getAvailableTimeSlots(input.doctorId, input.appointmentDate)).some(s => s.time === '08:30')).toBe(true);
    await expect(cancelAppointment({ appointmentId: a.appointmentId, reason: 'Again' })).rejects.toThrow(/cannot be changed/);
    await expect(rescheduleAppointment({ appointmentId: a.appointmentId, appointmentDate: input.appointmentDate, appointmentTime: '09:00' })).rejects.toThrow(/cannot be changed/);
  });
  it('filters names, IDs, dates, doctors and statuses', async () => {
    expect((await getAppointments({ search: 'Demo Patient 01' }))).toHaveLength(1);
    expect((await getAppointments({ search: 'Senuri' })).every(x => x.doctorId === 'DEMO-DR-01')).toBe(true);
    expect((await getAppointments({ search: 'DEMO-APT-001', status: 'CONFIRMED' }))).toHaveLength(1);
    expect(await getAppointments({ date: '2026-12-11', doctorId: 'DEMO-DR-02' })).toHaveLength(1);
    expect(await getAppointments({ search: 'no matching record' })).toEqual([]);
  });
  it('marks Sunday, lunch and doctor absence unavailable', async () => {
    expect((await getDoctorSchedule(input.doctorId, '2026-12-13')).slots.every(s => s.status === 'UNAVAILABLE')).toBe(true);
    expect((await getDoctorSchedule('DEMO-DR-03', input.appointmentDate)).slots.every(s => s.status === 'UNAVAILABLE')).toBe(true);
  });
});
