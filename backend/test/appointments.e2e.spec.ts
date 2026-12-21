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

describe('appointment HTTP API on isolated PostgreSQL', () => {
  let app: INestApplication, jwt: JwtService, db: PrismaService;
  const suffix = randomUUID().slice(0, 8);
  const staff = new Map<string, StaffUserRecord>();
  const ids: string[] = [];
  let doctorId: string, otherDoctorId: string, adminId: string, receptionistId: string, cashierId: string, patientId: string, scheduleId: string, bookedId: string;
  const future = new Date(Date.now() + 15 * 86_400_000 + 330 * 60_000).toISOString().slice(0, 10);
  const day = new Date(`${future}T12:00:00Z`).getUTCDay();
  const at = (hour: string) => `${future}T${hour}:00+05:30`;

  beforeAll(async () => {
    if (!process.env.SPRINT02_TEST_DATABASE_URL?.includes('/ayucare_sprint02_test')) throw new Error('Use isolated ayucare_sprint02_test only');
    const users = { findById: jest.fn(async (id: string) => staff.get(id) ?? null), findByEmail: jest.fn() };
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(STAFF_USER_STORE).useValue(users).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, forbidUnknownValues: true }));
    app.useGlobalFilters(new HttpErrorFilter());
    await app.init();
    jwt = app.get(JwtService);
    db = app.get(PrismaService);
    async function addStaff(role: StaffRole): Promise<string> {
      const row = await db.user.create({ data: { email: `${role.toLowerCase()}.${suffix}.${randomUUID().slice(0, 8)}@example.test`, passwordHash: 'synthetic-test-only', role } });
      ids.push(row.id);
      staff.set(row.id, { ...row, role });
      return row.id;
    }
    doctorId = await addStaff(StaffRole.DOCTOR);
    otherDoctorId = await addStaff(StaffRole.DOCTOR);
    adminId = await addStaff(StaffRole.CLINIC_ADMIN);
    receptionistId = await addStaff(StaffRole.RECEPTIONIST);
    cashierId = await addStaff(StaffRole.CASHIER);
    const patient = await db.patient.create({ data: { fullName: `Synthetic Appointment Patient ${suffix}`, registeredById: receptionistId } });
    patientId = patient.id;
    const response = await request(app.getHttpServer()).post('/api/v1/doctor-schedules').set('Authorization', await auth(adminId)).send({ doctorId, dayOfWeek: day, startMinute: 540, endMinute: 780 }).expect(201);
    scheduleId = response.body.id;
  });

  afterAll(async () => {
    if (db && patientId) {
      await db.appointment.deleteMany({ where: { doctorId } });
      await db.doctorSchedule.deleteMany({ where: { doctorId } });
      await db.patient.deleteMany({ where: { id: patientId } });
      await db.user.deleteMany({ where: { id: { in: ids } } });
    }
    await app?.close();
  });

  async function auth(id: string): Promise<string> { return `Bearer ${await jwt.signAsync({ sub: id, role: staff.get(id)!.role })}`; }
  const booking = (start = '09:00', end = '09:30') => ({ patientId, doctorId, startsAt: at(start), endsAt: at(end), reason: `Synthetic visit ${suffix}` });

  it('rejects unauthenticated and unauthorized requests', async () => {
    await request(app.getHttpServer()).get('/api/v1/appointments').expect(401);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', await auth(cashierId)).send(booking()).expect(403);
    await request(app.getHttpServer()).post('/api/v1/doctor-schedules').set('Authorization', await auth(receptionistId)).send({ doctorId, dayOfWeek: day, startMinute: 600, endMinute: 660 }).expect(403);
    await request(app.getHttpServer()).get(`/api/v1/doctor-schedules/availability?doctorId=${doctorId}&date=${future}`).set('Authorization', await auth(otherDoctorId)).expect(403);
  });

  it('validates input and unavailable doctors', async () => {
    const token = await auth(receptionistId);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send({ ...booking(), startsAt: 'not-a-date' }).expect(400);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send({ ...booking(), endsAt: at('08:30') }).expect(400);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send({ ...booking(), patientId: randomUUID() }).expect(404);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send({ ...booking(), doctorId: cashierId }).expect(409);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send(booking('14:00', '14:30')).expect(409);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send({ ...booking(), startsAt: `${future}T09:00:00` }).expect(400);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send({ ...booking(), status: 'COMPLETED' }).expect(400);
  });

  it('books, filters and exposes correct availability', async () => {
    const token = await auth(receptionistId);
    const created = await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send(booking()).expect(201);
    bookedId = created.body.id;
    expect(created.body).toMatchObject({ patientId, doctorId, scheduleId, status: 'SCHEDULED' });
    const list = await request(app.getHttpServer()).get(`/api/v1/appointments?doctorId=${doctorId}&date=${future}&search=${suffix}&page=1&limit=10`).set('Authorization', token).expect(200);
    expect(list.body.items.some((item: { id: string }) => item.id === bookedId)).toBe(true);
    const availability = await request(app.getHttpServer()).get(`/api/v1/doctor-schedules/availability?doctorId=${doctorId}&date=${future}`).set('Authorization', token).expect(200);
    expect(availability.body.slots).not.toContain(new Date(at('09:00')).toISOString());
    expect(availability.body.slots).toContain(new Date(at('09:30')).toISOString());
    await request(app.getHttpServer()).get(`/api/v1/appointments/${bookedId}`).set('Authorization', await auth(doctorId)).expect(200);
    await request(app.getHttpServer()).get(`/api/v1/appointments/${bookedId}`).set('Authorization', await auth(otherDoctorId)).expect(404);
  });

  it('rejects overlaps and concurrent double booking', async () => {
    const token = await auth(receptionistId);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send(booking('09:15', '09:45')).expect(409);
    const results = await Promise.all([request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send(booking('10:00', '10:30')), request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send(booking('10:00', '10:30'))]);
    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    await request(app.getHttpServer()).post(`/api/v1/appointments/${bookedId}/reschedule`).set('Authorization', token).send({ startsAt: at('10:00'), endsAt: at('10:30') }).expect(409);
    await request(app.getHttpServer()).patch(`/api/v1/doctor-schedules/${scheduleId}`).set('Authorization', await auth(adminId)).send({ startMinute: 630 }).expect(409);
  });

  it('reschedules then cancels with valid transitions', async () => {
    const token = await auth(receptionistId);
    const moved = await request(app.getHttpServer()).post(`/api/v1/appointments/${bookedId}/reschedule`).set('Authorization', token).send({ startsAt: at('11:00'), endsAt: at('11:30') }).expect(200);
    expect(moved.body.startsAt).toBe(new Date(at('11:00')).toISOString());
    await request(app.getHttpServer()).post(`/api/v1/appointments/${bookedId}/no-show`).set('Authorization', token).expect(409);
    const cancelled = await request(app.getHttpServer()).post(`/api/v1/appointments/${bookedId}/cancel`).set('Authorization', token).send({ reason: 'Synthetic cancellation' }).expect(200);
    expect(cancelled.body.cancellationReason).toBe('Synthetic cancellation');
    await request(app.getHttpServer()).post(`/api/v1/appointments/${bookedId}/cancel`).set('Authorization', token).expect(409);
    await request(app.getHttpServer()).patch(`/api/v1/appointments/${bookedId}`).set('Authorization', token).send({ reason: 'new' }).expect(409);
    await request(app.getHttpServer()).post('/api/v1/appointments').set('Authorization', token).send(booking()).expect(201);
  });

  it('marks only an ended scheduled appointment no-show', async () => {
    const start = new Date(Date.now() - 2 * 86_400_000);
    const end = new Date(start.getTime() + 30 * 60_000);
    const old = await db.appointment.create({ data: { patientId, doctorId, createdById: receptionistId, startsAt: start, endsAt: end } });
    const token = await auth(receptionistId);
    const changed = await request(app.getHttpServer()).post(`/api/v1/appointments/${old.id}/no-show`).set('Authorization', token).expect(200);
    expect(changed.body.status).toBe('NO_SHOW');
    await request(app.getHttpServer()).post(`/api/v1/appointments/${old.id}/no-show`).set('Authorization', token).expect(409);
  });
});
