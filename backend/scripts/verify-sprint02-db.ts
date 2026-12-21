import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

async function verify(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (process.env.NODE_ENV !== 'development' || !url) throw new Error('Development database is required');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const appointment = await prisma.appointment.findUnique({ where: { id: '02000000-0000-4000-8000-000000000003' }, include: { schedule: true, queueEntry: { include: { prediction: true } }, encounter: { include: { timing: true, prescriptions: { include: { items: true } } } } } });
    if (!appointment?.schedule || !appointment.queueEntry?.prediction || !appointment.encounter?.timing || appointment.encounter.prescriptions.length !== 1 || appointment.encounter.prescriptions[0].items.length !== 1) throw new Error('Synthetic graph is incomplete');
    if (appointment.queueEntry.patientId !== appointment.patientId || appointment.queueEntry.doctorId !== appointment.doctorId || appointment.encounter.patientId !== appointment.patientId || appointment.encounter.doctorId !== appointment.doctorId) throw new Error('Synthetic graph is inconsistent');
    const before = await prisma.queueEntry.count();
    let rejected = false;
    try {
      await prisma.$transaction(async (tx) => {
        const other = await tx.patient.create({ data: { fullName: 'Synthetic Transaction Patient', email: `rollback-${randomUUID()}@example.test` } });
        const booking = await tx.appointment.create({ data: { patientId: appointment.patientId, doctorId: appointment.doctorId, createdById: appointment.doctorId, startsAt: new Date('2027-02-03T09:00:00+05:30'), endsAt: new Date('2027-02-03T09:30:00+05:30') } });
        await tx.queueEntry.create({ data: { appointmentId: booking.id, patientId: other.id, doctorId: appointment.doctorId, queueDate: new Date('2027-02-03'), position: 1 } });
      });
    } catch { rejected = true; }
    if (!rejected || await prisma.queueEntry.count() !== before) throw new Error('Composite FK or transaction rollback failed');
    console.log('Sprint 02 synthetic graph and mismatched-patient FK verified; transaction rolled back.');
  } finally { await prisma.$disconnect(); }
}

void verify().catch(() => { console.error('Sprint 02 database verification failed.'); process.exitCode = 1; });
