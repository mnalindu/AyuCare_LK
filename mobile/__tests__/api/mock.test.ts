import { mockApi } from '@/api/mock';
import { DEMO_EMAILS, getDb } from '@/api/mock/db';
import { tokenStore } from '@/session/tokenStore';

import { FIXED_NOW, setupMock, signInAs } from '../helpers';

beforeEach(async () => {
  setupMock();
  await tokenStore.clear();
});

describe('mock auth', () => {
  it('signs in demo users and rejects unknown emails', async () => {
    const res = await mockApi.auth.demoLogin('PATIENT');
    expect(res.user.role).toBe('PATIENT');
    await expect(mockApi.auth.login('PATIENT', { email: 'nobody@example.com', password: 'x' })).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    const staff = await mockApi.auth.login('DOCTOR', { email: DEMO_EMAILS.staff, password: 'x' });
    expect(staff.user.role).toBe('RECEPTIONIST');
  });

  it('claims an account with matching clinic details only', async () => {
    const p = getDb().patients[3];
    if (!p) throw new Error('seed');
    await expect(
      mockApi.auth.claimVerify({ patientNumber: p.patientNumber, dateOfBirth: '1900-01-01', phone: p.phone }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' });
    await mockApi.auth.claimAccount({
      patientNumber: p.patientNumber,
      dateOfBirth: p.dateOfBirth,
      phone: p.phone,
      email: 'claimed@example.com',
      password: 'longpassword1',
    });
    await expect(mockApi.auth.login('PATIENT', { email: 'claimed@example.com', password: 'wrong' })).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
    const ok = await mockApi.auth.login('PATIENT', { email: 'claimed@example.com', password: 'longpassword1' });
    expect(ok.user.fullName).toBe(p.fullName);
  });

  it('requires a session for scoped data', async () => {
    await expect(mockApi.patient.getProfile()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});

describe('mock patient scoping and booking', () => {
  beforeEach(async () => {
    await signInAs('PATIENT');
  });

  it('only returns the signed-in patient’s appointments', async () => {
    const lists = await Promise.all([
      mockApi.patient.listAppointments('upcoming'),
      mockApi.patient.listAppointments('past'),
      mockApi.patient.listAppointments('cancelled'),
    ]);
    const all = lists.flat();
    const db = getDb();
    for (const a of all) {
      expect(db.appointments.find((x) => x.id === a.id)?.patientId).toBe('pat-1');
    }
    expect(lists[0].length).toBeGreaterThan(0);
    expect(lists[2].every((a) => a.status === 'CANCELLED')).toBe(true);
  });

  it('cannot read another patient’s appointment', async () => {
    const other = getDb().appointments.find((a) => a.patientId !== 'pat-1');
    if (!other) throw new Error('seed');
    await expect(mockApi.patient.getAppointment(other.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('forbids doctor endpoints for patients', async () => {
    await expect(mockApi.queue.getDoctorQueue()).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('books a free slot, then returns 409 when it is taken', async () => {
    const doctors = await mockApi.patient.listDoctors();
    const doctor = doctors.find((d) => d.id === 'doc-6' && d.nextAvailableDate);
    if (!doctor?.nextAvailableDate) throw new Error('seed');
    const slots = await mockApi.patient.getSlots(doctor.id, doctor.nextAvailableDate);
    const free = slots.filter((s) => s.available);
    const first = free[0];
    if (!first) throw new Error('no slot');
    const booked = await mockApi.patient.bookAppointment({ doctorId: doctor.id, date: doctor.nextAvailableDate, time: first.time });
    expect(booked.status).toBe('REQUESTED');
    expect(booked.canCancel).toBe(true);

    // Someone else takes the slot: second booking of the same slot → 409 SLOT_TAKEN.
    await expect(
      mockApi.patient.bookAppointment({ doctorId: doctor.id, date: doctor.nextAvailableDate, time: first.time }),
    ).rejects.toMatchObject({ status: 409, reason: 'SLOT_TAKEN' });

    // Same doctor, same day, another time → duplicate rule.
    const second = free[1];
    if (second) {
      await expect(
        mockApi.patient.bookAppointment({ doctorId: doctor.id, date: doctor.nextAvailableDate, time: second.time }),
      ).rejects.toMatchObject({ status: 409, reason: 'DUPLICATE_BOOKING' });
    }
  });

  it('cancels and reschedules only while allowed', async () => {
    const upcoming = await mockApi.patient.listAppointments('upcoming');
    const changeable = upcoming.find((a) => a.canCancel);
    if (!changeable) throw new Error('seed');
    const cancelled = await mockApi.patient.cancelAppointment(changeable.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.canCancel).toBe(false);
    await expect(mockApi.patient.cancelAppointment(changeable.id)).rejects.toMatchObject({ status: 409 });
  });

  it('shows the patient’s queue position without other patients’ data', async () => {
    const q = await mockApi.queue.getMyQueue();
    expect(q).not.toBeNull();
    expect(q?.status).toBe('WAITING');
    expect(q?.patientsAhead).toBe(2);
    expect(q?.estimatedWaitMinutes).toBe(30);
    expect(JSON.stringify(q)).not.toMatch(/Kasun|Tharindu|Dilshan|Sachini|Mohamed/);
  });
});

describe('mock doctor queue', () => {
  beforeEach(async () => {
    await signInAs('DOCTOR');
  });

  it('calls next, starts, completes and enforces 409 on double call', async () => {
    let q = await mockApi.queue.getDoctorQueue();
    expect(q.canCallNext).toBe(true);
    q = await mockApi.queue.callNext();
    expect(q.current?.status).toBe('CALLED');
    expect(q.current?.allowedActions).toEqual(['START', 'SKIP']);
    await expect(mockApi.queue.callNext()).rejects.toMatchObject({ status: 409 });
    const id = q.current?.id ?? '';
    q = await mockApi.queue.updateQueueEntry(id, 'START');
    expect(q.current?.status).toBe('IN_CONSULTATION');
    await expect(mockApi.queue.updateQueueEntry(id, 'START')).rejects.toMatchObject({ status: 409 });
    q = await mockApi.queue.updateQueueEntry(id, 'COMPLETE');
    expect(q.current).toBeNull();
    const appt = getDb().appointments.find((a) => getDb().queue.find((e) => e.id === id)?.appointmentId === a.id);
    expect(appt?.status).toBe('COMPLETED');
  });

  it('only lists the doctor’s own appointments and exposes allowedActions', async () => {
    const today = '2026-12-10';
    const list = await mockApi.doctor.listAppointments({ from: today, to: today });
    expect(list.length).toBe(10);
    for (const a of list) expect(getDb().appointments.find((x) => x.id === a.id)?.doctorId).toBe('doc-1');
    const checkedIn = list.find((a) => a.status === 'CHECKED_IN');
    expect(checkedIn?.allowedActions).toEqual(['MARK_COMPLETED', 'MARK_NO_SHOW']);
    const completed = list.find((a) => a.status === 'COMPLETED');
    expect(completed?.allowedActions).toEqual([]);
  });

  it('refuses summaries for patients not booked with this doctor', async () => {
    const unbooked = getDb().patients.find(
      (p) => !getDb().appointments.some((a) => a.patientId === p.id && a.doctorId === 'doc-1'),
    );
    if (unbooked) {
      await expect(mockApi.doctor.getPatientSummary(unbooked.id)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    }
    const booked = await mockApi.doctor.getPatientSummary('pat-1');
    expect(booked.fullName).toBe('Nimali Senanayake');
  });

  it('returns a schedule with leave days marked', async () => {
    const s = await mockApi.doctor.getSchedule('2026-12-10', '2026-12-16');
    expect(s.days).toHaveLength(7);
    const leave = s.days.find((d) => d.date === '2026-12-15');
    expect(leave?.available).toBe(false);
    expect(leave?.note).toBe('On leave');
    expect(FIXED_NOW).toBeDefined();
  });
});
