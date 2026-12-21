import { appointmentBoundary, appointmentStore, demoDoctors, demoPatients, patientName, doctorName } from '@/lib/demo/appointments';
import { clinicToday, timeHasPassed, validDate } from '@/lib/demo/dates';
import { bookingSchema } from '../validation';
import type { Appointment, AppointmentFilters, AppointmentService, CreateAppointmentInput, DoctorSchedule, TimeSlot } from '../types';

export const getDoctors = async () => [...demoDoctors];
export const getPatients = async () => [...demoPatients];
export function filterAppointments(records: Appointment[], filters: Partial<AppointmentFilters> = {}) {
  const query = filters.search?.trim().toLowerCase();
  return records.filter(a => (!query || [a.appointmentId, patientName(a.patientId), doctorName(a.doctorId)].some(text => text.toLowerCase().includes(query)))
    && (!filters.date || a.appointmentDate === filters.date) && (!filters.doctorId || a.doctorId === filters.doctorId) && (!filters.status || a.appointmentStatus === filters.status))
    .sort((a, b) => `${a.appointmentDate}${a.appointmentTime}${a.appointmentId}`.localeCompare(`${b.appointmentDate}${b.appointmentTime}${b.appointmentId}`));
}
export const getAppointments = async (filters?: Partial<AppointmentFilters>) => filterAppointments(appointmentBoundary.list(), filters);
export const getAppointmentById = async (id: string) => appointmentBoundary.find(id) ?? null;

export function buildDoctorSchedule(doctorId: string, date: string, excludeId?: string): DoctorSchedule {
  const doctor = demoDoctors.find(d => d.doctorId === doctorId);
  if (!doctor) throw new Error('Select a valid demo doctor.');
  if (!validDate(date)) throw new Error('Enter a valid schedule date.');
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  const records = appointmentBoundary.list();
  const slots: TimeSlot[] = [];
  for (let hour = 8; hour < 18; hour++) for (const minute of ['00', '30']) {
    const time = `${String(hour).padStart(2, '0')}:${minute}`;
    const occupied = records.find(a => a.appointmentId !== excludeId && a.doctorId === doctorId && a.appointmentDate === date && a.appointmentTime === time && a.appointmentStatus !== 'CANCELLED');
    const unavailable = !doctor.available || day === 0 || (day === 6 && hour >= 13) || hour === 12 || (doctorId === 'DEMO-DR-02' && hour < 10) || timeHasPassed(date, time);
    slots.push(occupied ? { time, status: 'BOOKED', appointmentId: occupied.appointmentId } : unavailable ? { time, status: 'UNAVAILABLE', reason: !doctor.available ? 'Doctor unavailable' : timeHasPassed(date, time) ? 'Time has passed' : 'Outside clinic hours' } : { time, status: 'AVAILABLE' });
  }
  return { doctorId, appointmentDate: date, slots, workingHours: 'Mon-Fri 08:00-18:00; Sat until 13:00. Lunch 12:00-13:00. Dr. Demo Arun starts at 10:00.' };
}
export const getDoctorSchedule = async (doctorId: string, date: string) => buildDoctorSchedule(doctorId, date);
export const getAvailableTimeSlots = async (doctorId: string, date: string, excludeId?: string) => buildDoctorSchedule(doctorId, date, excludeId).slots.filter(s => s.status === 'AVAILABLE');

function validateAvailability(input: Pick<CreateAppointmentInput, 'patientId' | 'doctorId' | 'appointmentDate' | 'appointmentTime'>, excludeId?: string) {
  if (!validDate(input.appointmentDate) || input.appointmentDate < clinicToday()) throw new Error('Choose today or a valid future date.');
  if (!demoPatients.some(p => p.patientId === input.patientId)) throw new Error('Select a valid demo patient.');
  if (!demoDoctors.some(d => d.doctorId === input.doctorId && d.available)) throw new Error('This doctor is unavailable.');
  if (!buildDoctorSchedule(input.doctorId, input.appointmentDate, excludeId).slots.some(s => s.time === input.appointmentTime && s.status === 'AVAILABLE')) throw new Error('This time slot is unavailable or has already been booked.');
  if (appointmentBoundary.list().some(a => a.appointmentId !== excludeId && a.patientId === input.patientId && a.appointmentDate === input.appointmentDate && a.appointmentTime === input.appointmentTime && a.appointmentStatus !== 'CANCELLED')) throw new Error('This patient already has an appointment at that time.');
}

export const createAppointment: AppointmentService['createAppointment'] = async raw => {
  const input = bookingSchema.parse(raw);
  validateAvailability(input);
  const timestamp = new Date().toISOString();
  const record: Appointment = { ...input, appointmentId: `DEMO-APT-${crypto.randomUUID()}`, appointmentStatus: 'PENDING', createdAt: timestamp, updatedAt: timestamp };
  appointmentStore.update(records => ({ value: [...records, record], result: record }));
  return record;
};
function editable(record: Appointment) {
  if (['CANCELLED', 'COMPLETED'].includes(record.appointmentStatus)) throw new Error('Cancelled or completed appointments cannot be changed.');
  if (record.queueEntryId) throw new Error('This patient has checked in. Manage the queue entry before changing the appointment.');
}
export const rescheduleAppointment: AppointmentService['rescheduleAppointment'] = async input => appointmentBoundary.update(input.appointmentId, record => {
  editable(record);
  if (input.appointmentDate === record.appointmentDate && input.appointmentTime === record.appointmentTime) throw new Error('Choose a different appointment time.');
  validateAvailability({ ...record, ...input }, record.appointmentId);
  return { ...record, appointmentDate: input.appointmentDate, appointmentTime: input.appointmentTime };
});
export const cancelAppointment: AppointmentService['cancelAppointment'] = async input => appointmentBoundary.update(input.appointmentId, record => {
  editable(record);
  const reason = input.reason.trim(); if (reason.length < 3 || reason.length > 500) throw new Error('Enter a cancellation reason of 3-500 characters.');
  return { ...record, appointmentStatus: 'CANCELLED', cancellationReason: reason };
});
export async function confirmAppointment(id: string) {
  return appointmentBoundary.update(id, record => {
    if (record.appointmentStatus !== 'PENDING') throw new Error('Only pending appointments can be confirmed.');
    if (record.appointmentDate < clinicToday()) throw new Error('A past appointment cannot be confirmed.');
    return { ...record, appointmentStatus: 'CONFIRMED' };
  });
}
export const appointmentService: AppointmentService = { getAppointments, getAppointmentById, createAppointment, rescheduleAppointment, cancelAppointment, confirmAppointment, getDoctors, getPatients, getDoctorSchedule, getAvailableTimeSlots };
