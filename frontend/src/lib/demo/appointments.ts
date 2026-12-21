import { z } from 'zod';
import { appointmentRecordSchema, type AppointmentQueueBoundary, type AppointmentRecord, type DoctorOption, type PatientOption } from '@/types/scheduling';
import { clinicToday, addDays } from './dates';
import { createDemoStore } from './store';

export const demoPatients: PatientOption[] = Array.from({ length: 12 }, (_, i) => ({ patientId: `DEMO-PT-${String(i + 1).padStart(3, '0')}`, name: `Demo Patient ${String(i + 1).padStart(2, '0')}`, age: 20 + i * 3 }));
export const demoDoctors: DoctorOption[] = [
  { doctorId: 'DEMO-DR-01', name: 'Dr. Demo Senuri', specialty: 'General practice', room: 'Room 01', available: true },
  { doctorId: 'DEMO-DR-02', name: 'Dr. Demo Arun', specialty: 'Family medicine', room: 'Room 02', available: true },
  { doctorId: 'DEMO-DR-03', name: 'Dr. Demo Maya', specialty: 'General practice', room: 'Room 03', available: false },
];
function seedAppointments(): AppointmentRecord[] {
  const today = clinicToday(); const timestamp = new Date().toISOString();
  const nextOpenDay = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay() === 0 ? addDays(date, 1) : date;
  const firstDate = nextOpenDay(today);
  const nextDate = nextOpenDay(addDays(firstDate, 1));
  const times = ['09:00', '10:00', '10:00', '10:30', '11:00', '11:30', '08:00', '11:00', '09:00', '10:00'];
  return Array.from({ length: 10 }, (_, i) => ({
    appointmentId: `DEMO-APT-${String(i + 1).padStart(3, '0')}`, patientId: demoPatients[i].patientId,
    doctorId: demoDoctors[i % 2].doctorId, appointmentDate: i < 8 ? firstDate : nextDate,
    appointmentTime: times[i],
    appointmentStatus: i === 5 ? 'PENDING' : i === 6 ? (firstDate === today ? 'COMPLETED' : 'PENDING') : i === 7 ? 'CANCELLED' : 'CONFIRMED',
    consultationType: i % 2 ? 'Follow-up' : 'General consultation', reason: 'Synthetic demonstration visit',
    createdAt: timestamp, updatedAt: timestamp,
  }));
}
export const appointmentStore = createDemoStore('ayucare.demo.appointments.v1', z.array(appointmentRecordSchema), seedAppointments);
export const appointmentBoundary: AppointmentQueueBoundary = {
  list: () => appointmentStore.read(),
  find: id => appointmentStore.read().find(record => record.appointmentId === id),
  update: (id, change) => appointmentStore.update(records => {
    const index = records.findIndex(record => record.appointmentId === id);
    if (index < 0) throw new Error('Appointment was not found.');
    const updated = { ...change(records[index]), updatedAt: new Date().toISOString() };
    records[index] = updated;
    return { value: records, result: updated };
  }),
};
export const patientName = (id: string) => demoPatients.find(p => p.patientId === id)?.name ?? 'Unknown demo patient';
export const doctorName = (id: string) => demoDoctors.find(d => d.doctorId === id)?.name ?? 'Unknown demo doctor';
