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

describe('clinical HTTP API on isolated PostgreSQL', () => {
  let app: INestApplication, jwt: JwtService, db: PrismaService;
  const users = new Map<string, StaffUserRecord>(), userIds: string[] = [];
  const suffix = randomUUID().slice(0, 8);
  let doctorId: string, otherDoctorId: string, receptionistId: string, pharmacistId: string, patientId: string, otherPatientId: string, appointmentId: string, queueId: string, encounterId: string, prescriptionId: string, itemId: string;
  const date = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
  async function auth(id: string): Promise<string> { return `Bearer ${await jwt.signAsync({ sub: id, role: users.get(id)!.role })}`; }
  beforeAll(async () => {
    if (!process.env.SPRINT02_TEST_DATABASE_URL?.includes('/ayucare_sprint02_test')) throw new Error('Use isolated test DB');
    const store = { findById: jest.fn(async (id: string) => users.get(id) ?? null), findByEmail: jest.fn() };
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(STAFF_USER_STORE).useValue(store).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, forbidUnknownValues: true }));
    app.useGlobalFilters(new HttpErrorFilter()); await app.init();
    jwt = app.get(JwtService); db = app.get(PrismaService);
    async function staff(role: StaffRole) {
      const row = await db.user.create({ data: { email: `${role.toLowerCase()}.${suffix}.${randomUUID().slice(0, 8)}@example.test`, passwordHash: 'synthetic-test-only', role } });
      userIds.push(row.id); users.set(row.id, { ...row, role }); return row.id;
    }
    doctorId = await staff(StaffRole.DOCTOR); otherDoctorId = await staff(StaffRole.DOCTOR);
    receptionistId = await staff(StaffRole.RECEPTIONIST); pharmacistId = await staff(StaffRole.PHARMACIST);
    patientId = (await db.patient.create({ data: { fullName: `Synthetic Clinical Patient ${suffix}`, registeredById: receptionistId } })).id;
    otherPatientId = (await db.patient.create({ data: { fullName: `Synthetic Other Patient ${suffix}`, registeredById: receptionistId } })).id;
    appointmentId = (await db.appointment.create({ data: { patientId, doctorId, createdById: receptionistId,
      startsAt: new Date(), endsAt: new Date(Date.now() + 60 * 60_000), status: 'CHECKED_IN' } })).id;
    queueId = (await db.queueEntry.create({ data: { appointmentId, patientId, doctorId, queueDate: new Date(`${date}T00:00:00.000Z`), position: 1, status: 'CALLED', calledAt: new Date() } })).id;
  });
  afterAll(async () => {
    if (db && doctorId) {
      await db.prescriptionItem.deleteMany({ where: { prescription: { doctorId } } });
      await db.prescription.deleteMany({ where: { doctorId } });
      await db.medicalHistory.deleteMany({ where: { patientId } });
      await db.queuePrediction.deleteMany({ where: { queueEntry: { doctorId } } });
      await db.consultationTiming.deleteMany({ where: { queueEntry: { doctorId } } });
      await db.clinicalEncounter.deleteMany({ where: { doctorId } });
      await db.queueEntry.deleteMany({ where: { doctorId } });
      await db.appointment.deleteMany({ where: { doctorId } });
      await db.patient.deleteMany({ where: { id: { in: [patientId, otherPatientId] } } });
      await db.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await app?.close();
  });
  it('enforces doctor assignment and starts a linked encounter', async () => {
    await request(app.getHttpServer()).post(`/api/v1/appointments/${appointmentId}/encounter`).send({ complaints: 'Synthetic symptom' }).expect(401);
    await request(app.getHttpServer()).post(`/api/v1/appointments/${appointmentId}/encounter`).set('Authorization', await auth(receptionistId)).send({ complaints: 'Synthetic symptom' }).expect(403);
    await request(app.getHttpServer()).post(`/api/v1/appointments/${appointmentId}/encounter`).set('Authorization', await auth(otherDoctorId)).send({ complaints: 'Synthetic symptom' }).expect(403);
    const created = await request(app.getHttpServer()).post(`/api/v1/appointments/${appointmentId}/encounter`).set('Authorization', await auth(doctorId))
      .send({ queueEntryId: queueId, complaints: 'Synthetic symptom', vitalSigns: { temperatureC: 37 }, observations: { alert: true } }).expect(201);
    encounterId = created.body.id;
    expect(created.body).toMatchObject({ patientId, doctorId, status: 'OPEN', complaints: 'Synthetic symptom' });
    expect((await db.queueEntry.findUniqueOrThrow({ where: { id: queueId } })).status).toBe('IN_CONSULTATION');
    expect((await db.consultationTiming.findUnique({ where: { queueEntryId: queueId } }))?.encounterId).toBe(encounterId);
    await request(app.getHttpServer()).post(`/api/v1/appointments/${appointmentId}/encounter`).set('Authorization', await auth(doctorId)).send({}).expect(409);
  });
  it('protects assigned patient history and validates clinical updates', async () => {
    const token = await auth(doctorId);
    await request(app.getHttpServer()).get(`/api/v1/patients/${patientId}/medical-history`).set('Authorization', await auth(otherDoctorId)).expect(404);
    await request(app.getHttpServer()).get(`/api/v1/patients/${otherPatientId}/medical-history`).set('Authorization', token).expect(404);
    const history = await request(app.getHttpServer()).post(`/api/v1/patients/${patientId}/medical-history`).set('Authorization', token).send({ summary: 'Synthetic history only' }).expect(201);
    expect(history.body.recordedById).toBe(doctorId);
    const rows = await request(app.getHttpServer()).get(`/api/v1/patients/${patientId}/medical-history`).set('Authorization', token).expect(200);
    expect(rows.body).toHaveLength(1);
    const assigned = await request(app.getHttpServer()).get('/api/v1/doctors/me/patients').set('Authorization', token).expect(200);
    expect(assigned.body.some((row: { id: string }) => row.id === patientId)).toBe(true);
    await request(app.getHttpServer()).patch(`/api/v1/encounters/${encounterId}`).set('Authorization', token).send({ vitalSigns: { temperatureC: 'bad' } }).expect(400);
    await request(app.getHttpServer()).patch(`/api/v1/encounters/${encounterId}`).set('Authorization', token).send({ findings: 'Synthetic finding', diagnosis: 'Synthetic diagnosis' }).expect(200);
    await request(app.getHttpServer()).get(`/api/v1/encounters/${encounterId}`).set('Authorization', await auth(otherDoctorId)).expect(404);
  });
  it('creates and edits a draft then protects the issued prescription', async () => {
    const token = await auth(doctorId);
    const draft = await request(app.getHttpServer()).post(`/api/v1/encounters/${encounterId}/prescriptions`).set('Authorization', token).send({ notes: 'Synthetic only' }).expect(201);
    prescriptionId = draft.body.id; expect(draft.body).toMatchObject({ status: 'DRAFT', authoredById: doctorId, patientId });
    await request(app.getHttpServer()).get(`/api/v1/prescriptions/${prescriptionId}`).set('Authorization', await auth(pharmacistId)).expect(404);
    await request(app.getHttpServer()).post(`/api/v1/prescriptions/${prescriptionId}/issue`).set('Authorization', token).expect(409);
    await request(app.getHttpServer()).post(`/api/v1/prescriptions/${prescriptionId}/items`).set('Authorization', token).send({ medicineName: '', dose: '1', frequency: 'daily' }).expect(400);
    const item = await request(app.getHttpServer()).post(`/api/v1/prescriptions/${prescriptionId}/items`).set('Authorization', token).send({ medicineName: 'Synthetic medicine', strength: '10 mg', dose: '1 tablet', route: 'oral', frequency: 'daily', durationDays: 2, instructions: 'Synthetic instruction' }).expect(201);
    itemId = item.body.id;
    const removable = await request(app.getHttpServer()).post(`/api/v1/prescriptions/${prescriptionId}/items`).set('Authorization', token).send({ medicineName: 'Synthetic second medicine', dose: '1 unit', frequency: 'daily' }).expect(201);
    await request(app.getHttpServer()).delete(`/api/v1/prescriptions/${prescriptionId}/items/${removable.body.id}`).set('Authorization', token).expect(200);
    await request(app.getHttpServer()).patch(`/api/v1/prescriptions/${prescriptionId}/items/${itemId}`).set('Authorization', token).send({ medicineName: 'Synthetic medicine', strength: '20 mg', dose: '1 tablet', route: 'oral', frequency: 'daily' }).expect(200);
    const preview = await request(app.getHttpServer()).get(`/api/v1/prescriptions/${prescriptionId}/preview`).set('Authorization', token).expect(200);
    expect(preview.body.items[0].strength).toBe('20 mg');
    await request(app.getHttpServer()).get(`/api/v1/prescriptions/${prescriptionId}`).set('Authorization', await auth(otherDoctorId)).expect(404);
    const issued = await request(app.getHttpServer()).post(`/api/v1/prescriptions/${prescriptionId}/issue`).set('Authorization', token).expect(200);
    expect(issued.body).toMatchObject({ status: 'ISSUED', finalizedById: doctorId, issuedAt: expect.any(String) });
    await request(app.getHttpServer()).get(`/api/v1/prescriptions/${prescriptionId}`).set('Authorization', await auth(pharmacistId)).expect(200);
    await request(app.getHttpServer()).patch(`/api/v1/prescriptions/${prescriptionId}`).set('Authorization', token).send({ notes: 'cannot change' }).expect(409);
    await request(app.getHttpServer()).delete(`/api/v1/prescriptions/${prescriptionId}/items/${itemId}`).set('Authorization', token).expect(409);
  });
  it('requires signing and completes queue, timing and appointment atomically', async () => {
    const token = await auth(doctorId);
    await request(app.getHttpServer()).post(`/api/v1/encounters/${encounterId}/complete`).set('Authorization', token).expect(409);
    await request(app.getHttpServer()).post(`/api/v1/queue/${queueId}/complete`).set('Authorization', token).expect(409);
    await request(app.getHttpServer()).post(`/api/v1/encounters/${encounterId}/sign`).set('Authorization', token).expect(200);
    await request(app.getHttpServer()).patch(`/api/v1/encounters/${encounterId}`).set('Authorization', token).send({ findings: 'late' }).expect(409);
    const completed = await request(app.getHttpServer()).post(`/api/v1/encounters/${encounterId}/complete`).set('Authorization', token).expect(200);
    expect(completed.body.endedAt).toBeTruthy();
    expect((await db.queueEntry.findUniqueOrThrow({ where: { id: queueId } })).status).toBe('COMPLETED');
    expect((await db.appointment.findUniqueOrThrow({ where: { id: appointmentId } })).status).toBe('COMPLETED');
    expect((await db.consultationTiming.findUniqueOrThrow({ where: { queueEntryId: queueId } })).endedAt).toBeTruthy();
    await request(app.getHttpServer()).post(`/api/v1/encounters/${encounterId}/complete`).set('Authorization', token).expect(409);
  });
});
