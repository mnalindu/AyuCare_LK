// Run via: Get-Content -Raw scripts/verify-docker-fullstack.cjs | docker exec -i ayucare-sprint02-backend-1 node
// Creates only synthetic .test staff and patient records in the configured Docker database.
const crypto = require('node:crypto');
const argon2 = require('argon2');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./dist/generated/prisma/client.js');

const base = 'http://frontend:3000';
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function request(path, method = 'GET', body, cookie) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...(!['GET', 'HEAD'].includes(method) ? { origin: base } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(`${method} ${path}: HTTP ${response.status} ${JSON.stringify(result?.message ?? '')}`);
  return { result, response };
}

async function main() {
  const suffix = crypto.randomBytes(6).toString('hex');
  const password = crypto.randomBytes(24).toString('base64url');
  const passwordHash = await argon2.hash(password);
  const admin = await prisma.user.create({ data: { email: `phase11-admin-${suffix}@ayucare.test`, passwordHash, role: 'CLINIC_ADMIN' } });
  const doctor = await prisma.user.create({ data: { email: `phase11-doctor-${suffix}@ayucare.test`, passwordHash, role: 'DOCTOR' } });
  const login = async (email) => {
    const { response } = await request('/api/auth/login', 'POST', { email, password });
    const cookies = response.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
    if (!cookies.includes('ayucare_session=')) throw new Error('Login did not set session cookie');
    if (response.headers.getSetCookie().some((value) => /;\s*Secure(?:;|$)/i.test(value))) throw new Error('Loopback HTTP session cookie unexpectedly has Secure attribute');
    return cookies;
  };
  const adminCookie = await login(admin.email);
  const doctorCookie = await login(doctor.email);
  console.log('Frontend BFF login: passed (admin and doctor)');
  const patient = (await request('/api/backend/patients', 'POST', { fullName: `Phase 11 Synthetic ${suffix}` }, adminCookie)).result;
  const colomboNow = new Date(Date.now() + 330 * 60000);
  const dayOfWeek = colomboNow.getUTCDay();
  const schedule = (await request('/api/backend/doctor-schedules', 'POST', { doctorId: doctor.id, dayOfWeek, startMinute: 0, endMinute: 1440 }, adminCookie)).result;
  const starts = new Date(Math.ceil(Date.now() / 60000) * 60000 + 10 * 60000);
  const ends = new Date(starts.getTime() + 30 * 60000);
  const localDate = (date) => new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 10);
  if (localDate(starts) !== localDate(new Date()) || localDate(ends) !== localDate(starts)) throw new Error('Not enough time remains today for a same-day test appointment');
  const appointment = (await request('/api/backend/appointments', 'POST', { patientId: patient.id, doctorId: doctor.id, scheduleId: schedule.id, startsAt: starts.toISOString(), endsAt: ends.toISOString() }, adminCookie)).result;
  const queue = (await request(`/api/backend/appointments/${appointment.id}/check-in`, 'POST', undefined, adminCookie)).result;
  const called = (await request('/api/backend/queue/call-next', 'POST', { doctorId: doctor.id, date: localDate(new Date()) }, adminCookie)).result;
  if (called.id !== queue.id || called.status !== 'CALLED') throw new Error('Call Next did not call the new queue entry');
  const encounter = (await request(`/api/backend/appointments/${appointment.id}/encounter`, 'POST', { queueEntryId: queue.id, complaints: 'Synthetic verification only' }, doctorCookie)).result;
  await request(`/api/backend/encounters/${encounter.id}/sign`, 'POST', undefined, doctorCookie);
  await request(`/api/backend/encounters/${encounter.id}/complete`, 'POST', undefined, doctorCookie);
  const finalAppointment = (await request(`/api/backend/appointments/${appointment.id}`, 'GET', undefined, adminCookie)).result;
  const finalQueue = (await request(`/api/backend/queue/${queue.id}`, 'GET', undefined, adminCookie)).result;
  if (finalAppointment.status !== 'COMPLETED' || finalQueue.status !== 'COMPLETED') throw new Error('Final appointment/queue status mismatch');
  console.log('Frontend BFF appointment -> queue -> consultation: passed');
  console.log(`Persistence check appointment ID: ${appointment.id}`);
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
