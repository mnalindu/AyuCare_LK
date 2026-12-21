import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appointmentStore } from '@/lib/demo/appointments';
import { createAppointment, confirmAppointment, cancelAppointment, getAppointmentById, getAppointments, getAvailableTimeSlots, rescheduleAppointment } from '@/features/appointments/services/mock-service';
import { checkInPatient, getEligibleAppointments, getQueue, callNextPatient, updateQueueStatus, getWaitingRoomDisplay, getEstimatedWaitingTime } from '@/features/queue/services/mock-service';
import { navigationForRole } from '@/components/layout/navigation';
import { StaffRole } from '@/types/auth';
const booking = { patientId: 'DEMO-PT-011', doctorId: 'DEMO-DR-01', appointmentDate: '2026-12-10', appointmentTime: '15:00', consultationType: 'General consultation', reason: 'Synthetic integrated workflow' };
beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-10T02:00:00Z')); });
afterEach(() => vi.useRealTimers());
describe('Combined appointment to queue workflow', () => {
  it('books, confirms, checks in, calls, displays and completes the same appointment', async () => {
    const appointment = await createAppointment(booking);
    expect((await getAppointments()).some(a => a.appointmentId === appointment.appointmentId)).toBe(true);
    expect((await getEligibleAppointments()).some(a => a.appointmentId === appointment.appointmentId)).toBe(false);
    await confirmAppointment(appointment.appointmentId);
    expect((await getEligibleAppointments()).some(a => a.appointmentId === appointment.appointmentId)).toBe(true);
    const entry = await checkInPatient({ appointmentId: appointment.appointmentId, patientId: appointment.patientId });
    expect((await getQueue()).some(q => q.queueEntryId === entry.queueEntryId)).toBe(true);
    expect(await getEstimatedWaitingTime(entry.queueEntryId)).toMatchObject({ position: 3, estimatedMinutes: 30 });
    expect((await getAppointmentById(appointment.appointmentId))?.queueEntryId).toBe(entry.queueEntryId);
    await expect(rescheduleAppointment({ appointmentId: appointment.appointmentId, appointmentDate: booking.appointmentDate, appointmentTime: '15:30' })).rejects.toThrow(/checked in/);
    await expect(cancelAppointment({ appointmentId: appointment.appointmentId, reason: 'Synthetic cancellation' })).rejects.toThrow(/checked in/);
    for (let i = 0; i < 3; i++) {
      const called = await callNextPatient(booking.doctorId);
      expect((await getWaitingRoomDisplay()).current.some(q => q.queueNumber === called.queueNumber)).toBe(true);
      await updateQueueStatus(called.queueEntryId, 'IN_CONSULTATION');
      await updateQueueStatus(called.queueEntryId, 'COMPLETED');
    }
    expect((await getAppointmentById(appointment.appointmentId))?.appointmentStatus).toBe('COMPLETED');
    expect((await getWaitingRoomDisplay()).current).toEqual([]);
    const saved = JSON.parse(localStorage.getItem(appointmentStore.key)!);
    expect(saved.filter((a: { appointmentId: string }) => a.appointmentId === appointment.appointmentId)).toHaveLength(1);
  });
  it('keeps cancellation, queue links and schedule availability consistent', async () => {
    const a = await createAppointment(booking); await confirmAppointment(a.appointmentId);
    const entry = await checkInPatient({ appointmentId: a.appointmentId, patientId: a.patientId });
    await updateQueueStatus(entry.queueEntryId, 'CANCELLED');
    expect((await getAppointmentById(a.appointmentId))?.queueEntryId).toBeUndefined();
    expect((await getEligibleAppointments()).some(item => item.appointmentId === a.appointmentId)).toBe(true);
    await cancelAppointment({ appointmentId: a.appointmentId, reason: 'Synthetic integrated cancellation' });
    expect((await getEligibleAppointments()).some(item => item.appointmentId === a.appointmentId)).toBe(false);
    expect((await getAvailableTimeSlots(a.doctorId, a.appointmentDate)).some(slot => slot.time === a.appointmentTime)).toBe(true);
  });
  it('includes both modules and hides reception navigation from doctors', () => {
    expect(navigationForRole(StaffRole.RECEPTIONIST).map(item => item.href)).toEqual(expect.arrayContaining(['/appointments', '/doctor-schedules', '/queue', '/reception', '/patients']));
    expect(navigationForRole(StaffRole.DOCTOR).some(item => item.href === '/reception')).toBe(false);
    expect(navigationForRole(StaffRole.PHARMACIST).some(item => item.scheduling)).toBe(false);
  });
});
