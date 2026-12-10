import type { AppointmentRecord, PatientOption, DoctorOption } from '@/types/scheduling';
export type { AppointmentStatus, PatientOption, DoctorOption } from '@/types/scheduling';
export type Appointment = AppointmentRecord;
export interface AppointmentFilters { search: string; date: string; doctorId: string; status: string }
export type SlotStatus = 'AVAILABLE' | 'BOOKED' | 'UNAVAILABLE';
export interface TimeSlot { time: string; status: SlotStatus; appointmentId?: string; reason?: string }
export interface DoctorSchedule { doctorId: string; appointmentDate: string; slots: TimeSlot[]; workingHours: string }
export interface CreateAppointmentInput { patientId: string; doctorId: string; appointmentDate: string; appointmentTime: string; consultationType: string; reason: string }
export interface RescheduleAppointmentInput { appointmentId: string; appointmentDate: string; appointmentTime: string }
export interface CancelAppointmentInput { appointmentId: string; reason: string }
export interface AppointmentService {
  getAppointments(filters?: Partial<AppointmentFilters>): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | null>;
  createAppointment(input: CreateAppointmentInput): Promise<Appointment>;
  rescheduleAppointment(input: RescheduleAppointmentInput): Promise<Appointment>;
  cancelAppointment(input: CancelAppointmentInput): Promise<Appointment>;
  confirmAppointment(id: string): Promise<Appointment>;
  getDoctors(): Promise<DoctorOption[]>;
  getPatients(): Promise<PatientOption[]>;
  getDoctorSchedule(doctorId: string, date: string): Promise<DoctorSchedule>;
  getAvailableTimeSlots(doctorId: string, date: string, excludeId?: string): Promise<TimeSlot[]>;
}
