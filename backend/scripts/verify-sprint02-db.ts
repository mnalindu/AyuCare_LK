import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

async function verify(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (process.env.NODE_ENV !== 'development' || !url) throw new Error('Development database is required');
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const appointmentId = '02000000-0000-4000-8000-000000000003';
    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { schedule: true, queueEntry: { include: { prediction: true } }, encounter: { include: { timing: true, prescriptions: { include: { items: true } } } } },
    });
    if (!appointment || !appointment.schedule || !appointment.queueEntry?.prediction || !appointment.encounter?.timing || appointment.encounter.prescriptions.length !== 1 || appointment.encounter.prescriptions[0].items.length !== 1) {
      throw new Error('Synthetic foundation graph is incomplete');
    }
    const { patientId, doctorId } = appointment;
    if (appointment.queueEntry.patientId !== patientId || appointment.queueEntry.doctorId !== doctorId || appointment.encounter.patientId !== patientId || appointment.encounter.doctorId !== doctorId) {
      throw new Error('Patient or doctor association is inconsistent');
    }
    const before = await prisma.queueEntry.count();
    let mismatchRejected = false;
    try {
      await prisma.$transaction(async (tx) => {
        const otherPatient = await tx.patient.create({ data: { fullName: 'Synthetic Transaction Patient', email: `rollback-${randomUUID()}@example.test` } });
        const newAppointment = await tx.appointment.create({ data: {
          patientId, doctorId, createdById: doctorId,
          startsAt: new Date('2027-02-03T09:00:00+05:30'), endsAt: new Date('2027-02-03T09:30:00+05:30'),
        } });
        await tx.queueEntry.create({ data: {
          appointmentId: newAppointment.id, patientId: otherPatient.id, doctorId,
          queueDate: new Date('2027-02-03'), position: 1,
        } });
      });
    } catch {
      mismatchRejected = true;
    }
    if (!mismatchRejected || await prisma.queueEntry.count() !== before) throw new Error('Composite foreign key did not reject a mismatched patient or rollback');
    console.log('Sprint 02 synthetic graph and mismatched-patient foreign key verified; test transaction rolled back.');
  } finally {
    await prisma.$disconnect();
  }
}

void verify().catch(() => {
  console.error('Sprint 02 database verification failed.');
  process.exitCode = 1;
});
