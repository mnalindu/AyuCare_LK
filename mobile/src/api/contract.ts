import type {
  Appointment,
  Branch,
  AuthTokens,
  BookAppointmentInput,
  ClaimAccountInput,
  ClaimVerifyInput,
  DayAvailability,
  Doctor,
  DoctorAppointment,
  DoctorAppointmentAction,
  DoctorProfile,
  DoctorQueue,
  LoginInput,
  LoginResult,
  MobileRole,
  PatientProfile,
  PatientQueue,
  PatientSummary,
  PublicDoctor,
  QueueAction,
  Schedule,
  SessionUser,
  Slot,
  UpdateProfileInput,
} from '@/types';

/** Functions the app uses. The real adapter and the mock adapter both implement these. */
export type AuthApi = {
  login(mode: MobileRole, input: LoginInput): Promise<LoginResult>;
  /** Mock mode only: signs in as the demo patient/doctor without a password. */
  demoLogin(role: MobileRole): Promise<LoginResult>;
  refresh(refreshToken: string): Promise<AuthTokens>;
  logout(refreshToken: string | null): Promise<void>;
  me(): Promise<SessionUser>;
  claimVerify(input: ClaimVerifyInput): Promise<void>;
  claimAccount(input: ClaimAccountInput): Promise<void>;
  forgotPassword(email: string): Promise<void>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
};

export type AppointmentScope = 'upcoming' | 'past' | 'cancelled';

export type PatientApi = {
  getProfile(): Promise<PatientProfile>;
  updateProfile(input: UpdateProfileInput): Promise<PatientProfile>;
  listAppointments(scope: AppointmentScope): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment>;
  bookAppointment(input: BookAppointmentInput): Promise<Appointment>;
  cancelAppointment(id: string, reason?: string): Promise<Appointment>;
  rescheduleAppointment(id: string, input: { date: string; time: string }): Promise<Appointment>;
  listDoctors(): Promise<Doctor[]>;
  getDoctorAvailability(doctorId: string, from: string, to: string): Promise<DayAvailability[]>;
  getSlots(doctorId: string, date: string): Promise<Slot[]>;
};

export type DoctorApi = {
  getProfile(): Promise<DoctorProfile>;
  listAppointments(params: { from: string; to: string; q?: string }): Promise<DoctorAppointment[]>;
  getAppointment(id: string): Promise<DoctorAppointment>;
  getPatientSummary(patientId: string): Promise<PatientSummary>;
  updateAppointmentStatus(id: string, action: DoctorAppointmentAction): Promise<DoctorAppointment>;
  getSchedule(from: string, to: string): Promise<Schedule>;
};

export type QueueApi = {
  getMyQueue(): Promise<PatientQueue | null>;
  getDoctorQueue(): Promise<DoctorQueue>;
  callNext(): Promise<DoctorQueue>;
  updateQueueEntry(entryId: string, action: QueueAction): Promise<DoctorQueue>;
};

/** Public, no-PII data of one branch (no sign-in needed). */
export type PublicApi = {
  /** `GET /public/doctors` on the branch's system: name and specialty only. */
  listDoctors(branch: Branch): Promise<PublicDoctor[]>;
};

export type Api = {
  auth: AuthApi;
  patient: PatientApi;
  doctor: DoctorApi;
  queue: QueueApi;
  public: PublicApi;
};
