import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { AppointmentStatus, EncounterStatus, PrescriptionStatus, QueueStatus } from '../generated/prisma/enums';
import type { StaffProfileDto } from '../auth/dto/login-response.dto';
import { StaffRole } from '../auth/roles';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { ClinicalFieldsDto, CreateEncounterDto, CreatePrescriptionDto, MedicalHistoryDto, PrescriptionItemDto, UpdatePrescriptionDto, UpdatePrescriptionItemDto } from './clinical.dto';

@Injectable()
export class ClinicalService {
  constructor(private readonly db: PrismaService, private readonly queue: QueueService) {}
  private async locks(tx: Prisma.TransactionClient, ...keys: string[]): Promise<void> {
    for (const key of [...new Set(keys)].sort()) await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}::text, 0))::text`;
  }
  private doctor(actor: StaffProfileDto, doctorId: string): void {
    if (actor.role !== StaffRole.DOCTOR || actor.id !== doctorId) throw new ForbiddenException('Assigned doctor only');
  }
  private validateFields(input: ClinicalFieldsDto): void {
    for (const value of Object.values(input.vitalSigns ?? {})) if (typeof value !== 'number' || !Number.isFinite(value)) throw new BadRequestException('Vital signs must be finite numbers');
    for (const value of Object.values(input.observations ?? {})) if (!['string', 'number', 'boolean'].includes(typeof value) || (typeof value === 'number' && !Number.isFinite(value))) throw new BadRequestException('Invalid observation value');
    if (Object.keys(input.vitalSigns ?? {}).length > 30 || Object.keys(input.observations ?? {}).length > 30) throw new BadRequestException('Too many observations');
  }
  private async encounter(id: string, actor: StaffProfileDto) {
    const row = await this.db.clinicalEncounter.findUnique({ where: { id }, include: { timing: true, prescriptions: { include: { items: true } } } });
    if (!row || actor.role !== StaffRole.DOCTOR || row.doctorId !== actor.id) throw new NotFoundException('Encounter not found');
    return row;
  }
  async assignedPatients(actor: StaffProfileDto) {
    if (actor.role !== StaffRole.DOCTOR) throw new ForbiddenException('Doctor only');
    const rows = await this.db.appointment.findMany({ where: { doctorId: actor.id, status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] } }, distinct: ['patientId'], include: { patient: { select: { id: true, patientNumber: true, fullName: true } } } });
    return rows.map((row) => row.patient);
  }
  private async assignedPatient(patientId: string, actor: StaffProfileDto): Promise<void> {
    if (actor.role !== StaffRole.DOCTOR) throw new ForbiddenException('Doctor only');
    const assigned = await this.db.appointment.findFirst({ where: { patientId, doctorId: actor.id, status: { notIn: [AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW] } }, select: { id: true } });
    if (!assigned) throw new NotFoundException('Assigned patient not found');
  }
  async history(patientId: string, actor: StaffProfileDto) {
    await this.assignedPatient(patientId, actor);
    return this.db.medicalHistory.findMany({ where: { patientId }, orderBy: { createdAt: 'desc' }, select: { id: true, patientId: true, recordedById: true, summary: true, createdAt: true, updatedAt: true } });
  }
  async addHistory(patientId: string, input: MedicalHistoryDto, actor: StaffProfileDto) {
    await this.assignedPatient(patientId, actor);
    if (!input.summary.trim()) throw new BadRequestException('History summary is required');
    return this.db.medicalHistory.create({ data: { patientId, recordedById: actor.id, summary: input.summary.trim() } });
  }
  async start(appointmentId: string, input: CreateEncounterDto, actor: StaffProfileDto) {
    this.validateFields(input);
    return this.db.$transaction(async (tx) => {
      const appointment = await tx.appointment.findUnique({ where: { id: appointmentId }, include: { queueEntry: true } });
      if (!appointment) throw new NotFoundException('Appointment not found');
      this.doctor(actor, appointment.doctorId);
      const entry = appointment.queueEntry;
      if (!entry || (input.queueEntryId && input.queueEntryId !== entry.id)) throw new ConflictException('Matching queue entry required');
      const date = entry.queueDate.toISOString().slice(0, 10);
      await this.locks(tx, `doctor:${entry.doctorId}`, `patient:${entry.patientId}`, `queue:${entry.doctorId}:${date}`);
      const current = await tx.queueEntry.findUniqueOrThrow({ where: { id: entry.id } });
      if (await tx.clinicalEncounter.findUnique({ where: { appointmentId } })) throw new ConflictException('Encounter already exists');
      if (current.status !== QueueStatus.CALLED && current.status !== QueueStatus.IN_CONSULTATION) throw new ConflictException('Patient must be called or in consultation');
      const now = new Date();
      const row = await tx.clinicalEncounter.create({ data: { appointmentId, queueEntryId: entry.id, patientId: entry.patientId, doctorId: entry.doctorId,
        startedAt: current.consultationStartedAt ?? now, complaints: input.complaints, notes: input.notes, findings: input.findings,
        diagnosis: input.diagnosis, observations: input.observations, vitalSigns: input.vitalSigns } });
      const timing = await tx.consultationTiming.findUnique({ where: { queueEntryId: entry.id } });
      if (timing) await tx.consultationTiming.update({ where: { id: timing.id }, data: { encounterId: row.id } });
      else await tx.consultationTiming.create({ data: { queueEntryId: entry.id, encounterId: row.id, startedAt: now } });
      if (current.status === QueueStatus.CALLED) {
        await tx.queueEntry.update({ where: { id: entry.id }, data: { status: QueueStatus.IN_CONSULTATION, consultationStartedAt: now } });
        await tx.appointment.update({ where: { id: appointmentId }, data: { status: AppointmentStatus.IN_PROGRESS, updatedById: actor.id } });
        await this.queue.recalculate(tx, entry.doctorId, entry.queueDate);
      }
      return tx.clinicalEncounter.findUniqueOrThrow({ where: { id: row.id }, include: { timing: true } });
    });
  }
  async findOne(id: string, actor: StaffProfileDto) { return this.encounter(id, actor); }
  async update(id: string, input: ClinicalFieldsDto, actor: StaffProfileDto) {
    this.validateFields(input);
    const row = await this.encounter(id, actor);
    if (row.status !== EncounterStatus.OPEN || row.endedAt) throw new ConflictException('Encounter is no longer editable');
    if (!Object.keys(input).length) throw new BadRequestException('Provide a clinical field');
    const result = await this.db.clinicalEncounter.updateMany({ where: { id, doctorId: actor.id, status: EncounterStatus.OPEN, endedAt: null }, data: { complaints: input.complaints, notes: input.notes, findings: input.findings,
      diagnosis: input.diagnosis, observations: input.observations, vitalSigns: input.vitalSigns } });
    if (!result.count) throw new ConflictException('Encounter is no longer editable');
    return this.db.clinicalEncounter.findUniqueOrThrow({ where: { id } });
  }
  async sign(id: string, actor: StaffProfileDto) {
    const row = await this.encounter(id, actor);
    const result = await this.db.clinicalEncounter.updateMany({ where: { id, status: EncounterStatus.OPEN, endedAt: null }, data: { status: EncounterStatus.SIGNED, signedAt: new Date() } });
    if (!result.count) throw new ConflictException('Encounter cannot be signed');
    return this.db.clinicalEncounter.findUniqueOrThrow({ where: { id: row.id } });
  }
  async complete(id: string, actor: StaffProfileDto) {
    const initial = await this.encounter(id, actor);
    if (!initial.queueEntryId) throw new ConflictException('Queue entry required');
    return this.db.$transaction(async (tx) => {
      const entry = await tx.queueEntry.findUniqueOrThrow({ where: { id: initial.queueEntryId! } });
      const date = entry.queueDate.toISOString().slice(0, 10);
      await this.locks(tx, `doctor:${entry.doctorId}`, `patient:${entry.patientId}`, `queue:${entry.doctorId}:${date}`);
      const row = await tx.clinicalEncounter.findUniqueOrThrow({ where: { id } });
      const current = await tx.queueEntry.findUniqueOrThrow({ where: { id: entry.id } });
      if (row.status !== EncounterStatus.SIGNED || row.endedAt || current.status !== QueueStatus.IN_CONSULTATION) throw new ConflictException('Signed active consultation required');
      const now = new Date();
      await tx.consultationTiming.update({ where: { queueEntryId: entry.id }, data: { endedAt: now, encounterId: id } });
      await tx.queueEntry.update({ where: { id: entry.id }, data: { status: QueueStatus.COMPLETED, completedAt: now } });
      await tx.appointment.update({ where: { id: row.appointmentId }, data: { status: AppointmentStatus.COMPLETED, updatedById: actor.id } });
      const completed = await tx.clinicalEncounter.update({ where: { id }, data: { endedAt: now } });
      await this.queue.recalculate(tx, entry.doctorId, entry.queueDate);
      return completed;
    });
  }
  private async prescription(id: string, actor: StaffProfileDto, write = false) {
    const row = await this.db.prescription.findUnique({ where: { id }, include: { items: { orderBy: { lineNumber: 'asc' } } } });
    if (!row) throw new NotFoundException('Prescription not found');
    if (actor.role === StaffRole.DOCTOR && row.doctorId === actor.id) return row;
    if (!write && actor.role === StaffRole.PHARMACIST && row.status === PrescriptionStatus.ISSUED) return row;
    throw new NotFoundException('Prescription not found');
  }
  async createPrescription(encounterId: string, input: CreatePrescriptionDto, actor: StaffProfileDto) {
    const encounter = await this.encounter(encounterId, actor);
    if (encounter.endedAt || encounter.status !== EncounterStatus.OPEN) throw new ConflictException('Encounter is not open');
    if (input.items?.length && input.items.length > 50) throw new BadRequestException('Too many prescription items');
    const items = input.items?.map((item, index) => ({ ...item, medicineName: item.medicineName.trim(), lineNumber: index + 1 }));
    if (items?.some((item) => !item.medicineName.trim() || !item.dose.trim() || !item.frequency.trim())) throw new BadRequestException('Medicine, dose and frequency required');
    return this.db.prescription.create({ data: { encounterId, patientId: encounter.patientId, doctorId: encounter.doctorId, authoredById: actor.id,
      notes: input.notes, items: items?.length ? { create: items } : undefined }, include: { items: true } });
  }
  async findPrescription(id: string, actor: StaffProfileDto) { return this.prescription(id, actor); }
  async preview(id: string, actor: StaffProfileDto) { return this.prescription(id, actor); }
  async listPrescriptions(encounterId: string, actor: StaffProfileDto) {
    if (actor.role === StaffRole.DOCTOR) await this.encounter(encounterId, actor);
    else if (actor.role !== StaffRole.PHARMACIST) throw new ForbiddenException('Not authorized');
    return this.db.prescription.findMany({ where: { encounterId, ...(actor.role === StaffRole.PHARMACIST ? { status: PrescriptionStatus.ISSUED } : {}) }, include: { items: true } });
  }
  private async draft(id: string, actor: StaffProfileDto) {
    const row = await this.prescription(id, actor, true);
    if (row.status !== PrescriptionStatus.DRAFT) throw new ConflictException('Finalized prescription cannot be changed');
    return row;
  }
  async updatePrescription(id: string, input: UpdatePrescriptionDto, actor: StaffProfileDto) {
    await this.draft(id, actor);
    if (input.notes === undefined) throw new BadRequestException('Provide notes');
    return this.db.$transaction(async (tx) => {
      await this.locks(tx, `prescription:${id}`);
      const changed = await tx.prescription.updateMany({ where: { id, status: PrescriptionStatus.DRAFT }, data: { notes: input.notes } });
      if (!changed.count) throw new ConflictException('Finalized prescription cannot be changed');
      return tx.prescription.findUniqueOrThrow({ where: { id }, include: { items: true } });
    });
  }
  async addItem(id: string, input: PrescriptionItemDto, actor: StaffProfileDto) {
    await this.draft(id, actor);
    if (!input.medicineName.trim() || !input.dose.trim() || !input.frequency.trim()) throw new BadRequestException('Medicine, dose and frequency required');
    return this.db.$transaction(async (tx) => {
      await this.locks(tx, `prescription:${id}`);
      const row = await tx.prescription.findUniqueOrThrow({ where: { id } });
      if (row.status !== PrescriptionStatus.DRAFT) throw new ConflictException('Finalized prescription cannot be changed');
      const last = await tx.prescriptionItem.aggregate({ where: { prescriptionId: id }, _max: { lineNumber: true } });
      return tx.prescriptionItem.create({ data: { ...input, medicineName: input.medicineName.trim(), prescriptionId: id, lineNumber: (last._max.lineNumber ?? 0) + 1 } });
    });
  }
  async updateItem(id: string, itemId: string, input: UpdatePrescriptionItemDto, actor: StaffProfileDto) {
    await this.draft(id, actor);
    const item = await this.db.prescriptionItem.findUnique({ where: { id: itemId } });
    if (!item || item.prescriptionId !== id) throw new NotFoundException('Prescription item not found');
    if (!input.medicineName.trim() || !input.dose.trim() || !input.frequency.trim()) throw new BadRequestException('Medicine, dose and frequency required');
    return this.db.$transaction(async (tx) => {
      await this.locks(tx, `prescription:${id}`);
      const current = await tx.prescription.findUniqueOrThrow({ where: { id } });
      if (current.status !== PrescriptionStatus.DRAFT) throw new ConflictException('Finalized prescription cannot be changed');
      return tx.prescriptionItem.update({ where: { id: itemId }, data: { ...input, medicineName: input.medicineName.trim() } });
    });
  }
  async removeItem(id: string, itemId: string, actor: StaffProfileDto) {
    await this.draft(id, actor);
    const item = await this.db.prescriptionItem.findUnique({ where: { id: itemId } });
    if (!item || item.prescriptionId !== id) throw new NotFoundException('Prescription item not found');
    await this.db.$transaction(async (tx) => {
      await this.locks(tx, `prescription:${id}`);
      const current = await tx.prescription.findUniqueOrThrow({ where: { id } });
      if (current.status !== PrescriptionStatus.DRAFT) throw new ConflictException('Finalized prescription cannot be changed');
      await tx.prescriptionItem.delete({ where: { id: itemId } });
    });
    return { removed: true };
  }
  async finalize(id: string, actor: StaffProfileDto) {
    await this.draft(id, actor);
    return this.db.$transaction(async (tx) => {
      await this.locks(tx, `prescription:${id}`);
      const row = await tx.prescription.findUniqueOrThrow({ where: { id }, include: { items: true } });
      if (row.status !== PrescriptionStatus.DRAFT || !row.items.length) throw new ConflictException('Draft with at least one item required');
      return tx.prescription.update({ where: { id }, data: { status: PrescriptionStatus.ISSUED, issuedAt: new Date(), finalizedById: actor.id }, include: { items: true } });
    });
  }
}
