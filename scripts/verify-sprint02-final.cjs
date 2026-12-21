// PowerShell: Get-Content -Raw scripts/verify-sprint02-final.cjs | docker exec -i ayucare-sprint02-backend-1 node
// Synthetic-only verification against the configured Docker database; never run on production.
const crypto = require('node:crypto');
const argon2 = require('argon2');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('./dist/generated/prisma/client.js');

const origin = 'http://frontend:3000';
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const localDate = (date) => new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 10);
const localDay = (date) => new Date(date.getTime() + 330 * 60000).getUTCDay();

async function call(path, method = 'GET', body, cookie, expected = 200) {
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...(!['GET', 'HEAD'].includes(method) ? { origin } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => null);
  if (response.status !== expected) throw new Error(`${method} ${path}: expected ${expected}, received ${response.status}; ${JSON.stringify(data?.message ?? '')}`);
  return { data, response };
}

async function main() {
  const suffix = crypto.randomBytes(6).toString('hex');
  const password = crypto.randomBytes(24).toString('base64url');
  const passwordHash = await argon2.hash(password);
  const admin = await prisma.user.create({ data: { email: `final-admin-${suffix}@ayucare.test`, passwordHash, role: 'CLINIC_ADMIN' } });
  const doctor = await prisma.user.create({ data: { email: `final-doctor-${suffix}@ayucare.test`, passwordHash, role: 'DOCTOR' } });
  const login = async (email) => {
    const { response } = await call('/api/auth/login', 'POST', { email, password });
    const cookie = response.headers.getSetCookie().map((value) => value.split(';')[0]).join('; ');
    if (!cookie.includes('ayucare_session=')) throw new Error('Session cookie missing');
    return cookie;
  };
  const adminCookie = await login(admin.email);
  const doctorCookie = await login(doctor.email);
  await call('/api/backend/patients', 'GET', undefined, undefined, 401);
  await call('/api/backend/doctor-schedules', 'POST', { doctorId: doctor.id, dayOfWeek: localDay(new Date()), startMinute: 0, endMinute: 1440 }, doctorCookie, 403);
  console.log('Login, session protection and role-based denial: passed');

  const patientA = (await call('/api/backend/patients', 'POST', { fullName: `Final Synthetic A ${suffix}` }, adminCookie, 201)).data;
  const patientB = (await call('/api/backend/patients', 'POST', { fullName: `Final Synthetic B ${suffix}` }, adminCookie, 201)).data;
  const updated = (await call(`/api/backend/patients/${patientA.id}`, 'PATCH', { fullName: `Final Synthetic Updated ${suffix}` }, adminCookie)).data;
  if (updated.fullName !== `Final Synthetic Updated ${suffix}`) throw new Error('Patient update not persisted');
  const patientRead = (await call(`/api/backend/patients/${patientA.id}`, 'GET', undefined, adminCookie)).data;
  if (patientRead.fullName !== updated.fullName) throw new Error('Patient read mismatch');
  console.log('Patient registration, update and retrieval: passed');

  const now = new Date();
  const firstStart = new Date(Math.ceil(now.getTime() / 60000) * 60000 + 3 * 60000);
  const firstEnd = new Date(firstStart.getTime() + 10 * 60000);
  const secondStart = new Date(firstEnd.getTime() + 2 * 60000);
  const secondEnd = new Date(secondStart.getTime() + 10 * 60000);
  if (localDate(now) !== localDate(secondEnd)) throw new Error('Same-day booking window has closed; rerun earlier in the Colombo day');
  const todaySchedule = (await call('/api/backend/doctor-schedules', 'POST', { doctorId: doctor.id, dayOfWeek: localDay(now), startMinute: 0, endMinute: 1440 }, adminCookie, 201)).data;
  const tomorrow = new Date(now.getTime() + 86400000);
  const tomorrowSchedule = (await call('/api/backend/doctor-schedules', 'POST', { doctorId: doctor.id, dayOfWeek: localDay(tomorrow), startMinute: 0, endMinute: 1440 }, adminCookie, 201)).data;
  const appointmentA = (await call('/api/backend/appointments', 'POST', { patientId: patientA.id, doctorId: doctor.id, scheduleId: todaySchedule.id, startsAt: firstStart.toISOString(), endsAt: firstEnd.toISOString() }, adminCookie, 201)).data;
  await call('/api/backend/appointments', 'POST', { patientId: patientB.id, doctorId: doctor.id, scheduleId: todaySchedule.id, startsAt: firstStart.toISOString(), endsAt: firstEnd.toISOString() }, adminCookie, 409);
  const appointmentB = (await call('/api/backend/appointments', 'POST', { patientId: patientB.id, doctorId: doctor.id, scheduleId: todaySchedule.id, startsAt: secondStart.toISOString(), endsAt: secondEnd.toISOString() }, adminCookie, 201)).data;
  const tomorrowDate = localDate(tomorrow);
  const futureStart = new Date(`${tomorrowDate}T09:00:00+05:30`);
  const futureEnd = new Date(`${tomorrowDate}T09:30:00+05:30`);
  const rescheduledStart = new Date(`${tomorrowDate}T10:00:00+05:30`);
  const rescheduledEnd = new Date(`${tomorrowDate}T10:30:00+05:30`);
  const future = (await call('/api/backend/appointments', 'POST', { patientId: patientA.id, doctorId: doctor.id, scheduleId: tomorrowSchedule.id, startsAt: futureStart.toISOString(), endsAt: futureEnd.toISOString() }, adminCookie, 201)).data;
  const rescheduled = (await call(`/api/backend/appointments/${future.id}/reschedule`, 'POST', { startsAt: rescheduledStart.toISOString(), endsAt: rescheduledEnd.toISOString() }, adminCookie)).data;
  if (rescheduled.startsAt !== rescheduledStart.toISOString()) throw new Error('Reschedule time mismatch');
  const cancelled = (await call(`/api/backend/appointments/${future.id}/cancel`, 'POST', { reason: 'Synthetic cancellation' }, adminCookie)).data;
  if (cancelled.status !== 'CANCELLED') throw new Error('Cancellation status mismatch');
  console.log('Scheduling, booking conflict, reschedule and cancellation: passed');

  const queueA = (await call(`/api/backend/appointments/${appointmentA.id}/check-in`, 'POST', undefined, adminCookie, 201)).data;
  const queueB = (await call(`/api/backend/appointments/${appointmentB.id}/check-in`, 'POST', undefined, adminCookie, 201)).data;
  if (queueB.position !== queueA.position + 1) throw new Error('Queue numbers are not sequential');
  if (!queueB.prediction?.isEstimate || queueB.prediction.estimatedWaitMinutes < 0 || queueB.prediction.waitingAhead < 1) throw new Error('Queue prediction is missing or invalid');
  const waiting = (await call(`/api/backend/waiting-room?doctorId=${doctor.id}&date=${localDate(now)}`, 'GET', undefined, adminCookie)).data;
  if (!waiting.entries?.length || /patientId|patientName|appointmentId|fullName|email|phone|diagnosis|complaints/i.test(JSON.stringify(waiting))) throw new Error('Waiting room data missing or contains private fields');
  const called = (await call('/api/backend/queue/call-next', 'POST', { doctorId: doctor.id, date: localDate(now) }, adminCookie)).data;
  if (called.id !== queueA.id || called.status !== 'CALLED') throw new Error('Call Next did not call first patient');
  console.log('Check-in, numbering, prediction, privacy and Call Next: passed');

  const history = (await call(`/api/backend/patients/${patientA.id}/medical-history`, 'POST', { summary: 'Synthetic history verification only' }, doctorCookie, 201)).data;
  const histories = (await call(`/api/backend/patients/${patientA.id}/medical-history`, 'GET', undefined, doctorCookie)).data;
  if (!history.id || !histories.some((item) => item.id === history.id)) throw new Error('Medical history missing');
  const encounter = (await call(`/api/backend/appointments/${appointmentA.id}/encounter`, 'POST', { queueEntryId: queueA.id, complaints: 'Synthetic symptom verification', findings: 'Synthetic findings' }, doctorCookie, 201)).data;
  const prescription = (await call(`/api/backend/encounters/${encounter.id}/prescriptions`, 'POST', { items: [{ medicineName: 'Synthetic test item', dose: '1 unit', frequency: 'once daily', durationDays: 1 }] }, doctorCookie, 201)).data;
  const issued = (await call(`/api/backend/prescriptions/${prescription.id}/issue`, 'POST', undefined, doctorCookie)).data;
  if (issued.status !== 'ISSUED') throw new Error('Prescription was not finalized');
  await call(`/api/backend/encounters/${encounter.id}/sign`, 'POST', undefined, doctorCookie);
  await call(`/api/backend/encounters/${encounter.id}/complete`, 'POST', undefined, doctorCookie);
  const finalAppointment = (await call(`/api/backend/appointments/${appointmentA.id}`, 'GET', undefined, adminCookie)).data;
  const finalQueue = (await call(`/api/backend/queue/${queueA.id}`, 'GET', undefined, adminCookie)).data;
  const finalPrescription = (await call(`/api/backend/prescriptions/${prescription.id}`, 'GET', undefined, doctorCookie)).data;
  if (finalAppointment.status !== 'COMPLETED' || finalQueue.status !== 'COMPLETED' || finalPrescription.status !== 'ISSUED') throw new Error('Final status mismatch');
  console.log('Medical history, encounter, prescription issue and completion: passed');
  console.log(`Persistence appointment ID: ${appointmentA.id}`);
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
