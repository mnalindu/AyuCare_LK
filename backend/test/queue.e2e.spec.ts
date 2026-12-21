import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { StaffRole } from '../src/auth/roles';
import { STAFF_USER_STORE, StaffUserRecord } from '../src/auth/staff-user.store';
import { HttpErrorFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('queue HTTP API on isolated PostgreSQL', () => {
  let app: INestApplication, jwt: JwtService, db: PrismaService;
  let doctorId: string, otherDoctorId: string, receptionistId: string, cashierId: string;
  const staff = new Map<string, StaffUserRecord>(), userIds: string[] = [], patientIds: string[] = [], appointmentIds: string[] = [];
  const suffix = randomUUID().slice(0, 8);
  const now = new Date(), local = new Date(now.getTime() + 330 * 60_000);
  const date = local.toISOString().slice(0, 10), day = local.getUTCDay();
  let firstId: string, secondId: string, firstQueueId: string, secondQueueId: string, walkInQueueId: string;

  async function auth(id: string): Promise<string> { return `Bearer ${await jwt.signAsync({ sub: id, role: staff.get(id)!.role })}`; }

  beforeAll(async () => {
    if (!process.env.SPRINT02_TEST_DATABASE_URL?.includes('/ayucare_sprint02_test')) throw new Error('Use isolated test database');
    const users = { findById: jest.fn(async (id: string) => staff.get(id) ?? null), findByEmail: jest.fn() };
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(STAFF_USER_STORE).useValue(users).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, forbidUnknownValues: true }));
    app.useGlobalFilters(new HttpErrorFilter()); await app.init();
    jwt = app.get(JwtService); db = app.get(PrismaService);
    async function addStaff(role: StaffRole): Promise<string> {
      const row = await db.user.create({ data: { email: `${role.toLowerCase()}.${suffix}.${randomUUID().slice(0, 8)}@example.test`, passwordHash: 'synthetic-test-only', role } });
      userIds.push(row.id); staff.set(row.id, { ...row, role }); return row.id;
    }
    doctorId = await addStaff(StaffRole.DOCTOR); otherDoctorId = await addStaff(StaffRole.DOCTOR);
    receptionistId = await addStaff(StaffRole.RECEPTIONIST); cashierId = await addStaff(StaffRole.CASHIER);
    await db.doctorSchedule.create({ data: { doctorId, dayOfWeek: day, startMinute: 0, endMinute: 1440 } });
    for (let index = 0; index < 3; index++) {
      const patient = await db.patient.create({ data: { fullName: `Synthetic Queue Patient ${index} ${suffix}`, registeredById: receptionistId } });
      patientIds.push(patient.id);
    }
    async function appointment(patientId: string): Promise<string> {
      const row = await db.appointment.create({ data: { patientId, doctorId, createdById: receptionistId, startsAt: new Date(), endsAt: new Date(Date.now() + 60 * 60_000) } });
      appointmentIds.push(row.id); return row.id;
    }
    firstId = await appointment(patientIds[0]); secondId = await appointment(patientIds[1]);
  }, 30_000);

  afterAll(async () => {
    if (db && doctorId) {
      await db.queuePrediction.deleteMany({ where: { queueEntry: { doctorId } } });
      await db.consultationTiming.deleteMany({ where: { queueEntry: { doctorId } } });
      await db.queueEntry.deleteMany({ where: { doctorId } });
      await db.appointment.deleteMany({ where: { doctorId } });
      await db.doctorSchedule.deleteMany({ where: { doctorId } });
      await db.patient.deleteMany({ where: { id: { in: patientIds } } });
      await db.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await app?.close();
  }, 30_000);

  it('enforces auth and returns a privacy-safe public waiting room', async () => {
    await request(app.getHttpServer()).get('/api/v1/queue').expect(401);
    await request(app.getHttpServer()).post(`/api/v1/appointments/${firstId}/check-in`).set('Authorization', await auth(cashierId)).expect(403);
    const room = await request(app.getHttpServer()).get(`/api/v1/waiting-room?doctorId=${doctorId}&date=${date}`).expect(200);
    expect(room.body).toEqual({ date, entries: [], notice: expect.stringContaining('estimates') });
  });

  it('assigns sequential numbers and prevents duplicate active check-ins', async () => {
    const token = await auth(receptionistId);
    const first = await request(app.getHttpServer()).post(`/api/v1/appointments/${firstId}/check-in`).set('Authorization', token).expect(201);
    firstQueueId = first.body.id; expect(first.body.position).toBe(1);
    expect(first.body.prediction).toMatchObject({ estimatedWaitMinutes: 0, waitingAhead: 0, basis: 'fallback', isEstimate: true });
    await request(app.getHttpServer()).post(`/api/v1/appointments/${firstId}/check-in`).set('Authorization', token).expect(409);
    const second = await request(app.getHttpServer()).post(`/api/v1/appointments/${secondId}/check-in`).set('Authorization', token).expect(201);
    secondQueueId = second.body.id; expect(second.body.position).toBe(2);
    expect(second.body.prediction).toMatchObject({ estimatedWaitMinutes: 15, waitingAhead: 1 });
    const duplicateAppointment = await db.appointment.create({ data: { patientId: patientIds[0], doctorId, createdById: receptionistId, startsAt: new Date(), endsAt: new Date(Date.now() + 60 * 60_000) } });
    appointmentIds.push(duplicateAppointment.id);
    await request(app.getHttpServer()).post(`/api/v1/appointments/${duplicateAppointment.id}/check-in`).set('Authorization', token).expect(409);
    const room = await request(app.getHttpServer()).get(`/api/v1/waiting-room?doctorId=${doctorId}&date=${date}`).expect(200);
    expect(room.body.entries.map((entry: { queueNumber: number }) => entry.queueNumber)).toEqual([1, 2]);
    const publicText = JSON.stringify(room.body);
    for (const patientId of patientIds) expect(publicText).not.toContain(patientId);
    expect(publicText).not.toContain('Synthetic Queue Patient');
  });

  it('serializes concurrent Call Next and recalculates waiting time', async () => {
    const token = await auth(receptionistId), body = { doctorId, date };
    const results = await Promise.all([request(app.getHttpServer()).post('/api/v1/queue/call-next').set('Authorization', token).send(body), request(app.getHttpServer()).post('/api/v1/queue/call-next').set('Authorization', token).send(body)]);
    expect(results.map((result) => result.status).sort()).toEqual([200, 409]);
    const called = await db.queueEntry.findUniqueOrThrow({ where: { id: firstQueueId } });
    expect(called.status).toBe('CALLED'); expect(called.calledAt).toBeTruthy();
    const second = await request(app.getHttpServer()).get(`/api/v1/queue/${secondQueueId}`).set('Authorization', token).expect(200);
    expect(second.body.prediction).toMatchObject({ estimatedWaitMinutes: 15, waitingAhead: 0, activeRemainingMinutes: 15 });
  });

  it('records consultation timing, completes, and supports authorized queue changes', async () => {
    const reception = await auth(receptionistId), doctor = await auth(doctorId);
    await request(app.getHttpServer()).post(`/api/v1/queue/${firstQueueId}/start`).set('Authorization', reception).expect(403);
    await request(app.getHttpServer()).post(`/api/v1/queue/${firstQueueId}/start`).set('Authorization', await auth(otherDoctorId)).expect(403);
    const started = await request(app.getHttpServer()).post(`/api/v1/queue/${firstQueueId}/start`).set('Authorization', doctor).expect(200);
    expect(started.body).toMatchObject({ status: 'IN_CONSULTATION', consultationStartedAt: expect.any(String) });
    await request(app.getHttpServer()).post(`/api/v1/queue/${firstQueueId}/start`).set('Authorization', doctor).expect(409);
    const completed = await request(app.getHttpServer()).post(`/api/v1/queue/${firstQueueId}/complete`).set('Authorization', doctor).expect(200);
    expect(completed.body).toMatchObject({ status: 'COMPLETED', completedAt: expect.any(String) });
    const timing = await db.consultationTiming.findUnique({ where: { queueEntryId: firstQueueId } });
    expect(timing?.endedAt).toBeTruthy();
    expect((await db.appointment.findUniqueOrThrow({ where: { id: firstId } })).status).toBe('COMPLETED');
    const second = await request(app.getHttpServer()).get(`/api/v1/queue/${secondQueueId}`).set('Authorization', reception).expect(200);
    expect(second.body.prediction.estimatedWaitMinutes).toBe(0);
    await request(app.getHttpServer()).post(`/api/v1/queue/${secondQueueId}/skip`).set('Authorization', reception).expect(200);
    const requeued = await request(app.getHttpServer()).post(`/api/v1/queue/${secondQueueId}/requeue`).set('Authorization', reception).expect(200);
    expect(requeued.body).toMatchObject({ status: 'WAITING', position: 3 });
    await request(app.getHttpServer()).post(`/api/v1/queue/${secondQueueId}/recalculate`).set('Authorization', reception).expect(200);
  });

  it('accepts approved walk-ins, filters staff queue and cancels safely', async () => {
    const token = await auth(receptionistId);
    const walkIn = await request(app.getHttpServer()).post('/api/v1/queue/walk-ins').set('Authorization', token).send({ patientId: patientIds[2], doctorId }).expect(201);
    walkInQueueId = walkIn.body.id; expect(walkIn.body).toMatchObject({ position: 4, isWalkIn: true, status: 'WAITING' });
    await request(app.getHttpServer()).post('/api/v1/queue/walk-ins').set('Authorization', token).send({ patientId: patientIds[2], doctorId }).expect(409);
    const list = await request(app.getHttpServer()).get(`/api/v1/queue?doctorId=${doctorId}&date=${date}&status=WAITING&search=${suffix}&page=1&limit=10`).set('Authorization', token).expect(200);
    expect(list.body.items.length).toBe(2);
    await request(app.getHttpServer()).get(`/api/v1/queue?doctorId=${doctorId}`).set('Authorization', await auth(otherDoctorId)).expect(403);
    const cancelled = await request(app.getHttpServer()).post(`/api/v1/queue/${walkInQueueId}/cancel`).set('Authorization', token).expect(200);
    expect(cancelled.body.status).toBe('CANCELLED'); expect(cancelled.body.cancelledAt).toBeTruthy();
    expect((await db.appointment.findUniqueOrThrow({ where: { id: walkIn.body.appointmentId } })).status).toBe('CANCELLED');
  });

  it('uses the doctor-specific historical median and active remaining time', async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    const historyDate = new Date(`${new Date(yesterday.getTime() + 330 * 60_000).toISOString().slice(0, 10)}T00:00:00.000Z`);
    for (const [index, duration] of [10, 20, 30].entries()) {
      const startedAt = new Date(yesterday.getTime() - (index + 1) * 60 * 60_000);
      const endedAt = new Date(startedAt.getTime() + duration * 60_000);
      const appointment = await db.appointment.create({ data: { patientId: patientIds[index], doctorId, createdById: receptionistId, startsAt: startedAt, endsAt: endedAt, status: 'COMPLETED' } });
      appointmentIds.push(appointment.id);
      const entry = await db.queueEntry.create({ data: { appointmentId: appointment.id, patientId: patientIds[index], doctorId, queueDate: historyDate, position: index + 1, status: 'COMPLETED', consultationStartedAt: startedAt, completedAt: endedAt } });
      await db.consultationTiming.create({ data: { queueEntryId: entry.id, startedAt, endedAt } });
    }
    const token = await auth(receptionistId);
    const median = await request(app.getHttpServer()).post(`/api/v1/queue/${secondQueueId}/recalculate`).set('Authorization', token).expect(200);
    expect(median.body.prediction).toMatchObject({ basis: 'doctor_median', baselineMinutes: 20, sampleCount: 3, estimatedWaitMinutes: 0 });
    const startedAt = new Date(Date.now() - 5 * 60_000);
    const activeAppointment = await db.appointment.create({ data: { patientId: patientIds[0], doctorId, createdById: receptionistId, startsAt: startedAt, endsAt: new Date(), status: 'IN_PROGRESS' } });
    appointmentIds.push(activeAppointment.id);
    const active = await db.queueEntry.create({ data: { appointmentId: activeAppointment.id, patientId: patientIds[0], doctorId,
      queueDate: new Date(`${date}T00:00:00.000Z`), position: 5, status: 'IN_CONSULTATION', consultationStartedAt: startedAt } });
    await db.consultationTiming.create({ data: { queueEntryId: active.id, startedAt } });
    const recalculated = await request(app.getHttpServer()).post(`/api/v1/queue/${secondQueueId}/recalculate`).set('Authorization', token).expect(200);
    expect(recalculated.body.prediction.baselineMinutes).toBe(20);
    expect(recalculated.body.prediction.activeRemainingMinutes).toBeGreaterThanOrEqual(14);
    expect(recalculated.body.prediction.activeRemainingMinutes).toBeLessThanOrEqual(15);
    expect(recalculated.body.prediction.estimatedWaitMinutes).toBe(recalculated.body.prediction.activeRemainingMinutes);
  });

  it('allocates distinct sequential queue numbers during concurrent check-ins', async () => {
    const appointmentIdsForRace: string[] = [];
    for (let index = 0; index < 2; index++) {
      const patient = await db.patient.create({ data: { fullName: `Synthetic Concurrent Queue ${index} ${suffix}`, registeredById: receptionistId } });
      patientIds.push(patient.id);
      const appointment = await db.appointment.create({ data: { patientId: patient.id, doctorId, createdById: receptionistId,
        startsAt: new Date(), endsAt: new Date(Date.now() + 60 * 60_000) } });
      appointmentIds.push(appointment.id); appointmentIdsForRace.push(appointment.id);
    }
    const token = await auth(receptionistId);
    const results = await Promise.all(appointmentIdsForRace.map((id) => request(app.getHttpServer()).post(`/api/v1/appointments/${id}/check-in`).set('Authorization', token)));
    expect(results.map((result) => result.status)).toEqual([201, 201]);
    const positions = results.map((result) => result.body.position).sort((a: number, b: number) => a - b);
    expect(positions[1]).toBe(positions[0] + 1);
  });
});
