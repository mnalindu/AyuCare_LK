import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const ids = {
  patient: '02000000-0000-4000-8000-000000000001',
  schedule: '02000000-0000-4000-8000-000000000002',
  appointment: '02000000-0000-4000-8000-000000000003',
  queue: '02000000-0000-4000-8000-000000000004',
  prediction: '02000000-0000-4000-8000-000000000005',
  encounter: '02000000-0000-4000-8000-000000000006',
  timing: '02000000-0000-4000-8000-000000000007',
  prescription: '02000000-0000-4000-8000-000000000008',
  item: '02000000-0000-4000-8000-000000000009',
} as const;

async function seed(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (process.env.NODE_ENV !== 'development' || !url) {
    throw new Error('Development database is required');
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const doctorEmail = 'sprint02.doctor@ayucare.test';
    const existingDoctor = await prisma.user.findUnique({ where: { email: doctorEmail }, select: { id: true, role: true, isActive: true } });
    if (existingDoctor && (!existingDoctor.isActive || existingDoctor.role !== 'DOCTOR')) {
      throw new Error('Synthetic doctor account is inactive or has an unexpected role');
    }
    const passwordHash = existingDoctor ? undefined : await argon2.hash(randomBytes(32).toString('base64url'), { type: argon2.argon2id });
    const existing = await prisma.patient.findUnique({ where: { id: ids.patient }, select: { fullName: true } });
    if (existing && existing.fullName !== 'Synthetic Sprint 02 Patient') {
      throw new Error('Synthetic patient ID is already in use; no rows were changed');
    }

    await prisma.$transaction(async (tx) => {
      const doctor = existingDoctor ?? await tx.user.create({ data: { email: doctorEmail, role: 'DOCTOR', passwordHash: passwordHash! } });
      await tx.patient.upsert({ where: { id: ids.patient }, update: {}, create: {
        id: ids.patient, fullName: 'Synthetic Sprint 02 Patient', email: 'sprint02.patient@ayucare.test', registeredById: doctor.id,
      } });
      await tx.doctorSchedule.upsert({ where: { id: ids.schedule }, update: {}, create: {
        id: ids.schedule, doctorId: doctor.id, dayOfWeek: 2, startMinute: 540, endMinute: 720,
      } });
      await tx.appointment.upsert({ where: { id: ids.appointment }, update: {}, create: {
        id: ids.appointment, patientId: ids.patient, doctorId: doctor.id, scheduleId: ids.schedule,
        startsAt: new Date('2027-01-13T09:00:00+05:30'), endsAt: new Date('2027-01-13T09:30:00+05:30'),
        reason: 'Synthetic development appointment', createdById: doctor.id,
      } });
      await tx.queueEntry.upsert({ where: { id: ids.queue }, update: {}, create: {
        id: ids.queue, appointmentId: ids.appointment, patientId: ids.patient, doctorId: doctor.id,
        queueDate: new Date('2027-01-13'), position: 1,
      } });
      await tx.queuePrediction.upsert({ where: { id: ids.prediction }, update: {}, create: {
        id: ids.prediction, queueEntryId: ids.queue, estimatedStartAt: new Date('2027-01-13T09:00:00+05:30'), estimatedWaitMinutes: 0,
      } });
      await tx.clinicalEncounter.upsert({ where: { id: ids.encounter }, update: {}, create: {
        id: ids.encounter, appointmentId: ids.appointment, queueEntryId: ids.queue,
        patientId: ids.patient, doctorId: doctor.id, notes: 'Synthetic development encounter',
      } });
      await tx.consultationTiming.upsert({ where: { id: ids.timing }, update: {}, create: {
        id: ids.timing, encounterId: ids.encounter, startedAt: new Date('2027-01-13T09:00:00+05:30'),
      } });
      await tx.prescription.upsert({ where: { id: ids.prescription }, update: {}, create: {
        id: ids.prescription, encounterId: ids.encounter, patientId: ids.patient, doctorId: doctor.id,
        notes: 'Synthetic example only',
      } });
      await tx.prescriptionItem.upsert({ where: { id: ids.item }, update: {}, create: {
        id: ids.item, prescriptionId: ids.prescription, lineNumber: 1,
        medicineName: 'Synthetic medicine', dose: 'Example dose', frequency: 'Example frequency', durationDays: 1, quantity: 1,
      } });
    });
    console.log('Synthetic Sprint 02 foundation records are present.');
  } finally {
    await prisma.$disconnect();
  }
}

void seed().catch(() => {
  console.error('Sprint 02 synthetic seed failed; check configuration and migration status.');
  process.exitCode = 1;
});
