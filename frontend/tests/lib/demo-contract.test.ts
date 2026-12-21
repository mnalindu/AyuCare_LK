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
  it('seeds appointments within clinic hours, including weekend initialization', () => {
    vi.useFakeTimers();
    try {
      for (const date of ['2026-12-10', '2026-12-12', '2026-12-13']) {
        localStorage.clear(); vi.setSystemTime(new Date(`${date}T02:00:00Z`));
        for (const a of appointmentBoundary.list()) {
          const day = new Date(`${a.appointmentDate}T12:00:00Z`).getUTCDay();
          expect(day).not.toBe(0);
          expect(a.appointmentTime >= '08:00' && a.appointmentTime < '18:00').toBe(true);
          expect(a.appointmentTime.startsWith('12:')).toBe(false);
          if (day === 6) expect(a.appointmentTime < '13:00').toBe(true);
          if (a.doctorId === 'DEMO-DR-02') expect(a.appointmentTime >= '10:00').toBe(true);
        }
      }
    } finally { vi.useRealTimers(); }
  });
});
