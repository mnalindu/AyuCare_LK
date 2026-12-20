import { roundWaitMinutes } from '@/lib/format';
import { selectedBranchId } from '@/session/branch';
import type { DoctorToday } from '@/types';

import type { HospitalApi } from '../../contract';
import { badRequest, clone, conflict, mockConfig, notFound, now, simulate } from '../core';
import { doctorSlotTimes, getDb, queueNumberLabel } from '../db';
import { autoAdvance } from '../queueRules';

import { sampleChainName } from './branches';
import { featuresOf } from './features';
import { forPatient, nowIso, randomCode } from './shared';

const PASS_MINUTES = 5;

export const mockHospital: HospitalApi = {
  async getBranchInfo(branch) {
    await simulate();
    const { doctors } = getDb(branch.id);
    // Sample hospitals have no confirmed contact, address or position: those stay null.
    const { contact } = branch;
    return clone({
      name: branch.name,
      chainName: sampleChainName(branch.chainId),
      city: branch.city,
      contact: { phone: contact?.phone ?? null, email: contact?.email ?? null, address: contact?.address ?? null, emergencyPhone: null },
      location: null,
      openingHours: [1, 2, 3, 4, 5, 6].map((day) => ({ day, open: '08:00', close: day === 6 ? '13:00' : '17:00' })),
      departments: [...new Set(doctors.map((d) => d.specialty))].map((name) => ({ name, description: null })),
      services: branch.services,
      features: featuresOf(branch.id),
      updatedAt: nowIso(),
    });
  },

  async getDoctorToday(branch, doctorId) {
    await simulate();
    if (branch.id === selectedBranchId()) autoAdvance();
    const db = getDb(branch.id);
    const doctor = db.doctors.find((d) => d.id === doctorId) ?? notFound();
    const { date, time } = now();
    const base = { doctorId, date, nowServing: null, waitingCount: 0, estimatedWaitMinutes: null, updatedAt: nowIso() };
    const startsAt = doctor.blocks[0]?.start;
    const endsAt = doctor.blocks[doctor.blocks.length - 1]?.end;
    if (!startsAt || !endsAt || doctorSlotTimes(doctor, date).length === 0) {
      return { ...base, session: 'NOT_WORKING', startsAt: null, endsAt: null };
    }
    const queue = db.queue.filter((q) => q.doctorId === doctorId && db.appointments.find((a) => a.id === q.appointmentId)?.date === date);
    const serving = queue.find((q) => q.status === 'CALLED' || q.status === 'IN_CONSULTATION');
    const started = time >= startsAt || serving !== undefined || queue.some((q) => q.status === 'COMPLETED');
    const session: DoctorToday['session'] = time >= endsAt ? 'ENDED' : started ? 'RUNNING' : 'NOT_STARTED';
    const waitingCount = queue.filter((q) => q.status === 'WAITING').length;
    const running = session === 'RUNNING';
    return {
      ...base,
      session,
      startsAt,
      endsAt,
      waitingCount,
      nowServing: running && serving ? queueNumberLabel(doctor.doctorLetter, serving.number) : null,
      estimatedWaitMinutes: running ? roundWaitMinutes(waitingCount * doctor.consultationMinutes) : null,
    };
  },

  getVisitPass: (id) =>
    forPatient((_db, me) => {
      const a = getDb().appointments.find((x) => x.id === id && x.patientId === me) ?? notFound();
      if (a.date !== now().date || (a.status !== 'CONFIRMED' && a.status !== 'REQUESTED')) {
        conflict('The visit pass is available on the day of the visit.', 'PASS_NOT_AVAILABLE');
      }
      const expiresAt = new Date(mockConfig.now().getTime() + PASS_MINUTES * 60_000).toISOString();
      return { token: `demo-${randomCode(24)}`, shortCode: randomCode(6), expiresAt, appointmentId: a.id };
    }),

  sendFeedback: (id, input) =>
    forPatient((db, me) => {
      const a = getDb().appointments.find((x) => x.id === id && x.patientId === me) ?? notFound();
      if (a.status !== 'COMPLETED') badRequest('You can give feedback after the visit.');
      if (![1, 2, 3, 4, 5].includes(input.rating)) badRequest('Choose 1 to 5.');
      if (db.feedback.has(id)) conflict('You already gave feedback for this visit.', 'FEEDBACK_EXISTS');
      db.feedback.add(id);
    }),
};
