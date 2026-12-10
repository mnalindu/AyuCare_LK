import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma, QueueEntry, QueuePrediction } from '../generated/prisma/client';
import { AppointmentStatus, EncounterStatus, QueueStatus } from '../generated/prisma/enums';
import type { AppEnv } from '../config/env';
import { StaffRole } from '../auth/roles';
import type { StaffProfileDto } from '../auth/dto/login-response.dto';
import { PrismaService } from '../prisma/prisma.service';
import { consultationBaseline, remainingMinutes, waitMinutes } from './prediction';
import { ListQueueDto, QueueEntryDto, QueueListDto, WaitingRoomDto, WalkInDto } from './dto/queue.dto';

const ACTIVE: QueueStatus[] = [QueueStatus.WAITING, QueueStatus.CALLED, QueueStatus.IN_CONSULTATION];
const NOTICE = 'Waiting times are estimates, not guaranteed.';

function localDate(value: Date): string { return new Date(value.getTime() + 330 * 60_000).toISOString().slice(0, 10); }
function dateValue(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new BadRequestException('Invalid Asia/Colombo date');
  return date;
}
function queueResponse(row: QueueEntry & { prediction?: QueuePrediction | null }): QueueEntryDto {
  const p = row.prediction;
  return {
    id: row.id, appointmentId: row.appointmentId, patientId: row.patientId, doctorId: row.doctorId,
    queueDate: row.queueDate.toISOString().slice(0, 10), position: row.position, isWalkIn: row.isWalkIn, status: row.status,
    checkedInAt: row.checkedInAt.toISOString(), calledAt: row.calledAt?.toISOString() ?? null,
    consultationStartedAt: row.consultationStartedAt?.toISOString() ?? null, completedAt: row.completedAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
    prediction: p ? { estimatedStartAt: p.estimatedStartAt?.toISOString() ?? null, estimatedWaitMinutes: p.estimatedWaitMinutes,
      waitingAhead: p.waitingAhead, baselineMinutes: p.baselineMinutes, activeRemainingMinutes: p.activeRemainingMinutes,
      sampleCount: p.sampleCount, basis: p.basis, generatedAt: p.generatedAt.toISOString(), isEstimate: true } : null,
  };
}

@Injectable()
export class QueueService {
  constructor(private readonly prisma: PrismaService, private readonly config: ConfigService<AppEnv, true>) {}

  private async locks(tx: Prisma.TransactionClient, ...keys: string[]): Promise<void> {
    for (const key of [...new Set(keys)].sort()) await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}::text, 0))::text`;
  }
  private queueKey(doctorId: string, date: string): string { return `queue:${doctorId}:${date}`; }
  private ownDoctor(actor: StaffProfileDto, doctorId: string): void {
    if (actor.role === StaffRole.DOCTOR && actor.id !== doctorId) throw new ForbiddenException('Assigned doctor only');
  }
  private assignedDoctor(actor: StaffProfileDto, doctorId: string): void {
    if (actor.role !== StaffRole.DOCTOR || actor.id !== doctorId) throw new ForbiddenException('Assigned doctor only');
  }
  private async duplicate(tx: Prisma.TransactionClient, patientId: string, date: Date): Promise<void> {
    const existing = await tx.queueEntry.findFirst({ where: { patientId, queueDate: date, status: { in: ACTIVE } }, select: { id: true } });
    if (existing) throw new ConflictException('Patient is already in an active queue');
  }
  private async nextPosition(tx: Prisma.TransactionClient, doctorId: string, date: Date): Promise<number> {
    const result = await tx.queueEntry.aggregate({ where: { doctorId, queueDate: date }, _max: { position: true } });
    return (result._max.position ?? 0) + 1;
  }

  async recalculate(tx: Prisma.TransactionClient, doctorId: string, date: Date): Promise<void> {
    const now = new Date();
    const cutoff = new Date(now.getTime() - 30 * 86_400_000);
    const [rows, samples] = await Promise.all([
      tx.queueEntry.findMany({ where: { doctorId, queueDate: date }, orderBy: { position: 'asc' } }),
      tx.consultationTiming.findMany({ where: { queueEntry: { doctorId }, endedAt: { gte: cutoff } }, orderBy: { endedAt: 'desc' }, take: 20, select: { startedAt: true, endedAt: true } }),
    ]);
    const durations = samples.filter((sample) => sample.endedAt).map((sample) => (sample.endedAt!.getTime() - sample.startedAt.getTime()) / 60_000);
    const baseline = consultationBaseline(durations, this.config.get('QUEUE_FALLBACK_MINUTES', { infer: true }));
    const active = rows.find((row) => row.status === QueueStatus.IN_CONSULTATION) ?? rows.find((row) => row.status === QueueStatus.CALLED);
    const activeRemaining = active ? remainingMinutes(active.consultationStartedAt, baseline.baselineMinutes, now, active.status === QueueStatus.CALLED) : 0;
    for (const row of rows) {
      const waitingAhead = row.status === QueueStatus.WAITING ? rows.filter((ahead) => ahead.status === QueueStatus.WAITING && ahead.position < row.position).length : 0;
      const wait = row.status === QueueStatus.WAITING ? waitMinutes(waitingAhead, baseline.baselineMinutes, activeRemaining) : 0;
      const estimate = ACTIVE.includes(row.status) ? new Date(now.getTime() + wait * 60_000) : null;
      const data = { estimatedStartAt: estimate, estimatedWaitMinutes: wait, waitingAhead, baselineMinutes: baseline.baselineMinutes,
        activeRemainingMinutes: row.status === QueueStatus.WAITING ? activeRemaining : 0, sampleCount: baseline.sampleCount,
        basis: baseline.basis, generatedAt: now };
      await tx.queuePrediction.upsert({ where: { queueEntryId: row.id }, create: { queueEntryId: row.id, ...data }, update: data });
    }
  }

  private async response(tx: Prisma.TransactionClient, id: string): Promise<QueueEntryDto> {
    return queueResponse(await tx.queueEntry.findUniqueOrThrow({ where: { id }, include: { prediction: true } }));
  }

  async checkIn(appointmentId: string, actorId: string): Promise<QueueEntryDto> {
    return this.prisma.$transaction(async (tx) => {
      const initial = await tx.appointment.findUnique({ where: { id: appointmentId } });
      if (!initial) throw new NotFoundException('Appointment not found');
      const date = localDate(new Date());
      await this.locks(tx, `doctor:${initial.doctorId}`, `patient:${initial.patientId}`, this.queueKey(initial.doctorId, date));
      const appointment = await tx.appointment.findUniqueOrThrow({ where: { id: appointmentId } });
      if (appointment.status !== AppointmentStatus.SCHEDULED) throw new ConflictException('Appointment is not scheduled');
      if (localDate(appointment.startsAt) !== date) throw new ConflictException('Check-in is only available on the appointment date');
      if (appointment.endsAt <= new Date()) throw new ConflictException('Appointment has already ended');
      const queueDate = dateValue(date);
      await this.duplicate(tx, appointment.patientId, queueDate);
      const [patient, doctor] = await Promise.all([
        tx.patient.findUnique({ where: { id: appointment.patientId }, select: { isActive: true } }),
        tx.user.findUnique({ where: { id: appointment.doctorId }, select: { role: true, isActive: true } }),
      ]);
      if (!patient?.isActive) throw new ConflictException('Patient is unavailable');
      if (!doctor?.isActive || doctor.role !== 'DOCTOR') throw new ConflictException('Doctor is unavailable');
      const id = (await tx.queueEntry.create({ data: { appointmentId, patientId: appointment.patientId, doctorId: appointment.doctorId,
        queueDate, position: await this.nextPosition(tx, appointment.doctorId, queueDate) } })).id;
      await tx.appointment.update({ where: { id: appointmentId }, data: { status: AppointmentStatus.CHECKED_IN, updatedById: actorId } });
      await this.recalculate(tx, appointment.doctorId, queueDate);
      return this.response(tx, id);
    });
  }

  async walkIn(input: WalkInDto, actorId: string): Promise<QueueEntryDto> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date(), date = localDate(now), queueDate = dateValue(date);
      await this.locks(tx, `doctor:${input.doctorId}`, `patient:${input.patientId}`, this.queueKey(input.doctorId, date));
      const [doctor, patient] = await Promise.all([
        tx.user.findUnique({ where: { id: input.doctorId }, select: { role: true, isActive: true } }),
        tx.patient.findUnique({ where: { id: input.patientId }, select: { isActive: true } }),
      ]);
      if (!doctor) throw new NotFoundException('Doctor not found');
      if (!doctor.isActive || doctor.role !== 'DOCTOR') throw new ConflictException('Doctor is unavailable');
      if (!patient) throw new NotFoundException('Patient not found');
      if (!patient.isActive) throw new ConflictException('Patient is inactive');
      await this.duplicate(tx, input.patientId, queueDate);
      const local = new Date(now.getTime() + 330 * 60_000);
      const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
      const schedule = await tx.doctorSchedule.findFirst({ where: { doctorId: input.doctorId, dayOfWeek: local.getUTCDay(), isActive: true, startMinute: { lte: minute }, endMinute: { gt: minute } } });
      if (!schedule) throw new ConflictException('Doctor is outside an active walk-in schedule');
      // A walk-in appointment is a queue linkage, not a promised booked slot.
      const appointment = await tx.appointment.create({ data: { patientId: input.patientId, doctorId: input.doctorId,
        scheduleId: schedule.id, startsAt: now, endsAt: new Date(now.getTime() + this.config.get('QUEUE_FALLBACK_MINUTES', { infer: true }) * 60_000),
        status: AppointmentStatus.CHECKED_IN, reason: 'Approved walk-in', createdById: actorId } });
      const id = (await tx.queueEntry.create({ data: { appointmentId: appointment.id, patientId: input.patientId, doctorId: input.doctorId,
        queueDate, position: await this.nextPosition(tx, input.doctorId, queueDate), isWalkIn: true } })).id;
      await this.recalculate(tx, input.doctorId, queueDate);
      return this.response(tx, id);
    });
  }

  async list(input: ListQueueDto, actor: StaffProfileDto): Promise<QueueListDto> {
    if (actor.role === StaffRole.DOCTOR && input.doctorId && input.doctorId !== actor.id) throw new ForbiddenException('Own queue only');
    const page = input.page ?? 1, limit = input.limit ?? 20, skip = (page - 1) * limit;
    if (!Number.isSafeInteger(skip)) throw new BadRequestException('Pagination offset is too large');
    const search = input.search?.trim();
    const terms: Prisma.QueueEntryWhereInput[] = [];
    if (search) {
      terms.push({ patient: { fullName: { contains: search, mode: 'insensitive' } } });
      if (/^\d+$/.test(search) && Number.isSafeInteger(Number(search))) terms.push({ position: Number(search) }, { patient: { patientNumber: Number(search) } });
    }
    const where: Prisma.QueueEntryWhereInput = { doctorId: actor.role === StaffRole.DOCTOR ? actor.id : input.doctorId,
      queueDate: input.date ? dateValue(input.date) : undefined, status: input.status, OR: terms.length ? terms : undefined };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.queueEntry.count({ where }),
      this.prisma.queueEntry.findMany({ where, include: { prediction: true }, orderBy: [{ queueDate: 'desc' }, { position: 'asc' }], skip, take: limit }),
    ]);
    return { items: rows.map(queueResponse), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, actor: StaffProfileDto): Promise<QueueEntryDto> {
    const row = await this.prisma.queueEntry.findUnique({ where: { id }, include: { prediction: true } });
    if (!row || (actor.role === StaffRole.DOCTOR && actor.id !== row.doctorId)) throw new NotFoundException('Queue entry not found');
    return queueResponse(row);
  }

  async waitingRoom(doctorId: string, date: string): Promise<WaitingRoomDto> {
    const queueDate = dateValue(date);
    const rows = await this.prisma.queueEntry.findMany({ where: { doctorId, queueDate, status: { in: ACTIVE } }, include: { prediction: true }, orderBy: { position: 'asc' } });
    return { date, entries: rows.map((row) => ({ queueNumber: row.position, status: row.status,
      estimatedWaitMinutes: Math.max(0, row.prediction?.estimatedWaitMinutes ?? 0) })), notice: NOTICE };
  }

  async callNext(doctorId: string, date: string, actor: StaffProfileDto): Promise<QueueEntryDto> {
    this.ownDoctor(actor, doctorId);
    const queueDate = dateValue(date);
    if (date !== localDate(new Date())) throw new ConflictException('Can only call patients from today’s queue');
    return this.prisma.$transaction(async (tx) => {
      await this.locks(tx, `doctor:${doctorId}`, this.queueKey(doctorId, date));
      const active = await tx.queueEntry.findFirst({ where: { doctorId, queueDate, status: { in: [QueueStatus.CALLED, QueueStatus.IN_CONSULTATION] } }, select: { id: true } });
      if (active) throw new ConflictException('Doctor already has an active call or consultation');
      const next = await tx.queueEntry.findFirst({ where: { doctorId, queueDate, status: QueueStatus.WAITING }, orderBy: { position: 'asc' } });
      if (!next) throw new NotFoundException('No eligible waiting patient');
      await tx.queueEntry.update({ where: { id: next.id }, data: { status: QueueStatus.CALLED, calledAt: new Date() } });
      await this.recalculate(tx, doctorId, queueDate);
      return this.response(tx, next.id);
    });
  }

  async change(id: string, action: 'call' | 'start' | 'complete' | 'skip' | 'cancel' | 'requeue' | 'recalculate', actor: StaffProfileDto): Promise<QueueEntryDto> {
    return this.prisma.$transaction(async (tx) => {
      const initial = await tx.queueEntry.findUnique({ where: { id } });
      if (!initial) throw new NotFoundException('Queue entry not found');
      this.ownDoctor(actor, initial.doctorId);
      if (action === 'start' || action === 'complete') this.assignedDoctor(actor, initial.doctorId);
      const date = initial.queueDate.toISOString().slice(0, 10);
      if (['call', 'start', 'complete', 'skip', 'requeue'].includes(action) && date !== localDate(new Date())) throw new ConflictException('Queue action is only available on its local date');
      await this.locks(tx, `doctor:${initial.doctorId}`, `patient:${initial.patientId}`, this.queueKey(initial.doctorId, date));
      const row = await tx.queueEntry.findUniqueOrThrow({ where: { id } });
      const now = new Date();
      if (action === 'call') {
        if (row.status !== QueueStatus.WAITING) throw new ConflictException('Only waiting patients may be called');
        const active = await tx.queueEntry.findFirst({ where: { doctorId: row.doctorId, queueDate: row.queueDate, status: { in: [QueueStatus.CALLED, QueueStatus.IN_CONSULTATION] } } });
        if (active) throw new ConflictException('Doctor already has an active call or consultation');
        await tx.queueEntry.update({ where: { id }, data: { status: QueueStatus.CALLED, calledAt: now } });
      } else if (action === 'start') {
        if (row.status !== QueueStatus.CALLED) throw new ConflictException('Only called patients may start consultation');
        const existingEncounter = await tx.clinicalEncounter.findUnique({ where: { queueEntryId: id }, include: { timing: true } });
        if (existingEncounter?.timing) {
          await tx.consultationTiming.update({ where: { id: existingEncounter.timing.id }, data: { queueEntryId: id, startedAt: now, endedAt: null } });
        } else {
          await tx.consultationTiming.create({ data: { queueEntryId: id, startedAt: now } });
        }
        await tx.queueEntry.update({ where: { id }, data: { status: QueueStatus.IN_CONSULTATION, consultationStartedAt: now } });
        await tx.appointment.update({ where: { id: row.appointmentId }, data: { status: AppointmentStatus.IN_PROGRESS, updatedById: actor.id } });
      } else if (action === 'complete') {
        if (row.status !== QueueStatus.IN_CONSULTATION) throw new ConflictException('Only active consultations may complete');
        const encounter = await tx.clinicalEncounter.findUnique({ where: { queueEntryId: id } });
        if (encounter && (encounter.status !== EncounterStatus.SIGNED || encounter.endedAt)) throw new ConflictException('Linked encounter must be signed before completion');
        await tx.consultationTiming.update({ where: { queueEntryId: id }, data: { endedAt: now } });
        await tx.queueEntry.update({ where: { id }, data: { status: QueueStatus.COMPLETED, completedAt: now } });
        await tx.appointment.update({ where: { id: row.appointmentId }, data: { status: AppointmentStatus.COMPLETED, updatedById: actor.id } });
        if (encounter) await tx.clinicalEncounter.update({ where: { id: encounter.id }, data: { endedAt: now } });
      } else if (action === 'skip') {
        if (row.status !== QueueStatus.WAITING && row.status !== QueueStatus.CALLED) throw new ConflictException('Only waiting or called patients may be skipped');
        await tx.queueEntry.update({ where: { id }, data: { status: QueueStatus.SKIPPED } });
      } else if (action === 'requeue') {
        if (row.status !== QueueStatus.SKIPPED) throw new ConflictException('Only skipped patients may rejoin');
        await this.duplicate(tx, row.patientId, row.queueDate);
        await tx.queueEntry.update({ where: { id }, data: { status: QueueStatus.WAITING, calledAt: null, position: await this.nextPosition(tx, row.doctorId, row.queueDate) } });
      } else if (action === 'cancel') {
        if (row.status !== QueueStatus.WAITING && row.status !== QueueStatus.CALLED && row.status !== QueueStatus.SKIPPED) throw new ConflictException('Cannot cancel an active or completed consultation');
        await tx.queueEntry.update({ where: { id }, data: { status: QueueStatus.CANCELLED, cancelledAt: now } });
        await tx.appointment.update({ where: { id: row.appointmentId }, data: { status: AppointmentStatus.CANCELLED, updatedById: actor.id } });
      }
      await this.recalculate(tx, row.doctorId, row.queueDate);
      return this.response(tx, id);
    });
  }
}
