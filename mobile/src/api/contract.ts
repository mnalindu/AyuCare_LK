import type {
  AccessLogEntry,
  Appointment,
  AuthTokens,
  Bill,
  BillStatus,
  BillSummary,
  BookAppointmentInput,
  Branch,
  BranchInfo,
  ClaimAccountInput,
  ClaimVerifyInput,
  Consent,
  CreatePharmacyOrderInput,
  DayAvailability,
  DeviceSession,
  Doctor,
  DoctorToday,
  FamilyLink,
  FamilyLinkInput,
  FeedbackInput,
  HealthReading,
  HealthSummary,
  LabReport,
  LabTrend,
  LoginInput,
  LoginResult,
  PageQuery,
  Paginated,
  PatientNotification,
  PatientProfile,
  PatientQueue,
  PatientRequest,
  PatientRequestInput,
  PharmacyOrder,
  Prescription,
  PublicDoctor,
  PushDeviceInput,
  ReadingInput,
  ReadingType,
  ReauthResult,
  SessionUser,
  Slot,
  UnreadCount,
  UpdateProfileInput,
  VisitDetail,
  VisitPass,
  VisitSummary,
} from '@/types';

/** Functions the app uses. The real adapter and the mock adapter both implement these. */
export type AuthApi = {
  login(input: LoginInput): Promise<LoginResult>;
  /** Mock mode only: signs in as the demo patient without a password. */
  demoLogin(): Promise<LoginResult>;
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

export type QueueApi = {
  getMyQueue(): Promise<PatientQueue | null>;
};

/** Public, no-PII data of one branch (no sign-in needed). */
export type PublicApi = {
  /** `GET /public/doctors` on the branch's system: name and specialty only. */
  listDoctors(branch: Branch): Promise<PublicDoctor[]>;
};

/** The hospital itself and the visit day. */
export type HospitalApi = {
  /** `GET /public/branch`: no sign-in needed. */
  getBranchInfo(branch: Branch): Promise<BranchInfo>;
  getDoctorToday(branch: Branch, doctorId: string): Promise<DoctorToday>;
  getVisitPass(appointmentId: string): Promise<VisitPass>;
  sendFeedback(appointmentId: string, input: FeedbackInput): Promise<void>;
};

export type RecordsApi = {
  listVisits(page?: PageQuery): Promise<Paginated<VisitSummary>>;
  getVisit(id: string): Promise<VisitDetail>;
  getHealthSummary(): Promise<HealthSummary>;
  listPrescriptions(page?: PageQuery): Promise<Paginated<Prescription>>;
  getPrescription(id: string): Promise<Prescription>;
  listLabReports(page?: PageQuery): Promise<Paginated<LabReport>>;
  getLabReport(id: string): Promise<LabReport>;
  getLabTrend(testCode: string, unit: string): Promise<LabTrend>;
};

export type PharmacyApi = {
  listOrders(page?: PageQuery): Promise<Paginated<PharmacyOrder>>;
  getOrder(id: string): Promise<PharmacyOrder>;
  /** One key for each time the patient decides to send; the same key never makes a second order. */
  createOrder(input: CreatePharmacyOrderInput, idempotencyKey: string): Promise<PharmacyOrder>;
  cancelOrder(id: string, reason?: string): Promise<PharmacyOrder>;
};

export type BillsApi = {
  /** `null` = every status. */
  listBills(status: BillStatus | null, page?: PageQuery): Promise<Paginated<BillSummary>>;
  getBill(id: string): Promise<Bill>;
};

export type NotificationsApi = {
  list(page?: PageQuery): Promise<Paginated<PatientNotification>>;
  unreadCount(): Promise<UnreadCount>;
  markRead(id: string): Promise<void>;
  markAllRead(): Promise<void>;
  registerPush(input: PushDeviceInput): Promise<void>;
  removePush(): Promise<void>;
};

export type FamilyApi = {
  listLinks(): Promise<FamilyLink[]>;
  /** The answer is the same whether or not such a patient exists. */
  requestLink(input: FamilyLinkInput, idempotencyKey: string): Promise<FamilyLink>;
  removeLink(id: string): Promise<void>;
};

export type PrivacyApi = {
  getConsent(): Promise<Consent>;
  giveConsent(version: string): Promise<Consent>;
  withdrawConsent(): Promise<void>;
  listSessions(): Promise<DeviceSession[]>;
  endSession(id: string): Promise<void>;
  endOtherSessions(): Promise<void>;
  listAccessLog(page?: PageQuery): Promise<Paginated<AccessLogEntry>>;
  listRequests(page?: PageQuery): Promise<Paginated<PatientRequest>>;
  /** `reauthToken` is needed for everything except a correction. */
  createRequest(input: PatientRequestInput, idempotencyKey: string, reauthToken?: string): Promise<PatientRequest>;
  reauth(password: string): Promise<ReauthResult>;
};

export type TrackerApi = {
  /** `null` = every type. */
  listReadings(type: ReadingType | null, page?: PageQuery): Promise<Paginated<HealthReading>>;
  addReading(input: ReadingInput, idempotencyKey: string): Promise<HealthReading>;
  updateReading(id: string, input: ReadingInput): Promise<HealthReading>;
  deleteReading(id: string): Promise<void>;
};

export type Api = {
  auth: AuthApi;
  patient: PatientApi;
  queue: QueueApi;
  public: PublicApi;
  hospital: HospitalApi;
  records: RecordsApi;
  pharmacy: PharmacyApi;
  bills: BillsApi;
  notifications: NotificationsApi;
  family: FamilyApi;
  privacy: PrivacyApi;
  tracker: TrackerApi;
};
