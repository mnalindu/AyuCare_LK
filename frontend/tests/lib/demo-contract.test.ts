import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appointmentBoundary, appointmentStore, demoDoctors, demoPatients } from '@/lib/demo/appointments';
import { clinicToday, validDate, addDays } from '@/lib/demo/dates';
import { StaffRole } from '@/types/auth';
import { canManageScheduling } from '@/components/layout/sprint-access';

describe('Shared scheduling boundary', () => {
  beforeEach(() => localStorage.clear());
  it('uses consistent synthetic identities and persists changes', () => {
    const records = appointmentBoundary.list();
    expect(records).toHaveLength(10);
    expect(records.every(a => demoPatients.some(p => p.patientId === a.patientId) && demoDoctors.some(d => d.doctorId === a.doctorId))).toBe(true);
    appointmentBoundary.update(records[0].appointmentId, record => ({ ...record, appointmentStatus: 'CANCELLED' }));
    expect(appointmentStore.read()[0].appointmentStatus).toBe('CANCELLED');
  });
  it('surfaces corrupt and unavailable storage without replacing it', () => {
    localStorage.setItem(appointmentStore.key, 'broken');
    expect(() => appointmentBoundary.list()).toThrow(/invalid/);
    expect(localStorage.getItem(appointmentStore.key)).toBe('broken');
    const spy = vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => { throw new Error(); });
    expect(() => appointmentBoundary.list()).toThrow(/unavailable/); spy.mockRestore();
  });
  it('uses Colombo dates and rejects impossible calendar dates', () => {
    expect(clinicToday(new Date('2026-12-09T20:00:00Z'))).toBe('2026-12-10');
    expect(validDate('2026-02-30')).toBe(false); expect(validDate('2026-12-10')).toBe(true);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('keeps demographic read-only roles out of booking mutations', () => {
    expect(canManageScheduling(StaffRole.RECEPTIONIST)).toBe(true);
    expect(canManageScheduling(StaffRole.DOCTOR)).toBe(false);
    expect(canManageScheduling(StaffRole.PHARMACIST)).toBe(false);
  });
});
