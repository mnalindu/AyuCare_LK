import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AppointmentStatus } from '../generated/prisma/enums';
import type { Appointment, DoctorSchedule, Prisma } from '../generated/prisma/client';
import { StaffRole } from '../auth/roles';
import type { StaffProfileDto } from '../auth/dto/login-response.dto';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentListResponseDto, AppointmentResponseDto, CreateAppointmentDto, ListAppointmentsQueryDto, RescheduleAppointmentDto, UpdateAppointmentDto } from './dto/appointment.dto';
import { AvailabilityResponseDto, CreateScheduleDto, ListSchedulesQueryDto, ScheduleResponseDto, UpdateScheduleDto } from './dto/schedule.dto';

const COLOMBO_OFFSET_MINUTES = 330; // Asia/Colombo has no DST; API inputs still require an explicit offset.
const ACTIVE_STATUSES: AppointmentStatus[] = [AppointmentStatus.SCHEDULED, AppointmentStatus.CHECKED_IN, AppointmentStatus.IN_PROGRESS, AppointmentStatus.COMPLETED];

function localParts(value: Date): { date: string; day: number; minute: number } {
  const local = new Date(value.getTime() + COLOMBO_OFFSET_MINUTES * 60_000);
  return { date: local.toISOString().slice(0, 10), day: local.getUTCDay(), minute: local.getUTCHours() * 60 + local.getUTCMinutes() };
}
function localDateBounds(date: string): { start: Date; end: Date; day: number } {
  const start = new Date(`${date}T00:00:00+05:30`);
  if (Number.isNaN(start.getTime()) || localParts(start).date !== date) throw new BadRequestException('Invalid Asia/Colombo date');
  return { start, end: new Date(start.getTime() + 86_400_000), day: localParts(start).day };
}
function toAppointment(row: Appointment): AppointmentResponseDto {
  return { ...row, startsAt: row.startsAt.toISOString(), endsAt: row.endsAt.toISOString(), createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}
function toSchedule(row: DoctorSchedule): ScheduleResponseDto {
  return { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}
function prismaCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private async locks(tx: Prisma.TransactionClient, ...ids: string[]): Promise<void> {
    // All booking and schedule writes acquire the same doctor key. Patient key also prevents
    // simultaneous bookings for one patient with different doctors.
    for (const key of [...new Set(ids)].sort()) {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}::text, 0))::text`;
    }
  }

  private async activeDoctor(tx: Prisma.TransactionClient, doctorId: string): Promise<void> {
    const doctor = await tx.user.findUnique({ where: { id: doctorId }, select: { role: true, isActive: true } });
    if (!doctor) throw new NotFoundException('Doctor not found');
    if (!doctor.isActive || doctor.role !== 'DOCTOR') throw new ConflictException('Doctor is unavailable');
  }

  private async activePatient(tx: Prisma.TransactionClient, patientId: string): Promise<void> {
    const patient = await tx.patient.findUnique({ where: { id: patientId }, select: { isActive: true } });
    if (!patient) throw new NotFoundException('Patient not found');
    if (!patient.isActive) throw new ConflictException('Patient is inactive');
  }

  private parseInterval(startsAt: string, endsAt: string): { start: Date; end: Date; local: ReturnType<typeof localParts> } {
    const start = new Date(startsAt), end = new Date(endsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) throw new BadRequestException('startsAt must precede endsAt');
    if (start <= new Date()) throw new BadRequestException('Appointment must be in the future');
    const local = localParts(start), endLocal = localParts(end);
    if (local.date !== endLocal.date || end.getTime() - start.getTime() > 86_400_000) throw new BadRequestException('Appointment must end on the same Asia/Colombo date');
    if (start.getSeconds() || start.getMilliseconds() || end.getSeconds() || end.getMilliseconds()) throw new BadRequestException('Use whole-minute appointment times');
    return { start, end, local };
  }

  private async ensureAvailable(tx: Prisma.TransactionClient, patientId: string, doctorId: string, start: Date, end: Date, scheduleId?: string | null, excludeId?: string): Promise<string> {
    const local = localParts(start), endLocal = localParts(end);
    const schedules = await tx.doctorSchedule.findMany({ where: { doctorId, dayOfWeek: local.day, isActive: true, ...(scheduleId ? { id: scheduleId } : {}) } });
    const schedule = schedules.find((row) => row.startMinute <= local.minute && row.endMinute >= endLocal.minute);
    if (!schedule) throw new ConflictException('Doctor is outside an active schedule');
    const clash = await tx.appointment.findFirst({ where: {
      id: excludeId ? { not: excludeId } : undefined,
      status: { in: ACTIVE_STATUSES }, startsAt: { lt: end }, endsAt: { gt: start },
      OR: [{ doctorId }, { patientId }],
    }, select: { id: true } });
    if (clash) throw new ConflictException('Doctor or patient already has an overlapping appointment');
    return schedule.id;
  }

  async create(input: CreateAppointmentDto, actorId: string): Promise<AppointmentResponseDto> {
    const { start, end } = this.parseInterval(input.startsAt, input.endsAt);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.locks(tx, `doctor:${input.doctorId}`, `patient:${input.patientId}`);
        await this.activeDoctor(tx, input.doctorId);
        await this.activePatient(tx, input.patientId);
        const scheduleId = await this.ensureAvailable(tx, input.patientId, input.doctorId, start, end, input.scheduleId);
        return toAppointment(await tx.appointment.create({ data: {
          patientId: input.patientId, doctorId: input.doctorId, scheduleId,
          startsAt: start, endsAt: end, reason: input.reason?.trim() || null, createdById: actorId,
        } }));
      });
    } catch (error) {
      if (prismaCode(error, 'P2002') || prismaCode(error, 'P2034')) throw new ConflictException('Booking conflict; retry with another slot');
      throw error;
    }
  }

  async list(query: ListAppointmentsQueryDto, actor: StaffProfileDto): Promise<AppointmentListResponseDto> {
    const page = query.page ?? 1, limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    if (!Number.isSafeInteger(skip)) throw new BadRequestException('Pagination offset is too large');
    if (actor.role === StaffRole.DOCTOR && query.doctorId && query.doctorId !== actor.id) throw new ForbiddenException('Assigned doctor only');
    const terms: Prisma.AppointmentWhereInput[] = [];
    const search = query.search?.trim();
    if (search) {
      terms.push({ reason: { contains: search, mode: 'insensitive' } }, { patient: { fullName: { contains: search, mode: 'insensitive' } } });
      if (/^\d+$/.test(search) && Number.isSafeInteger(Number(search))) terms.push({ patient: { patientNumber: Number(search) } });
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search)) terms.push({ OR: [{ id: search }, { patientId: search }] });
    }
    const bounds = query.date ? localDateBounds(query.date) : null;
    const where: Prisma.AppointmentWhereInput = {
      doctorId: actor.role === StaffRole.DOCTOR ? actor.id : query.doctorId,
      patientId: query.patientId, status: query.status,
      startsAt: bounds ? { gte: bounds.start, lt: bounds.end } : undefined,
      OR: terms.length ? terms : undefined,
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.appointment.count({ where }),
      this.prisma.appointment.findMany({ where, orderBy: [{ startsAt: 'asc' }, { id: 'asc' }], skip, take: limit }),
    ]);
    return { items: items.map(toAppointment), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, actor: StaffProfileDto): Promise<AppointmentResponseDto> {
    const row = await this.prisma.appointment.findUnique({ where: { id } });
    if (!row || (actor.role === StaffRole.DOCTOR && row.doctorId !== actor.id)) throw new NotFoundException('Appointment not found');
    return toAppointment(row);
  }

  async update(id: string, input: UpdateAppointmentDto | RescheduleAppointmentDto, actorId: string): Promise<AppointmentResponseDto> {
    if (!Object.keys(input).length) throw new BadRequestException('Provide an update field');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await tx.appointment.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException('Appointment not found');
        await this.locks(tx, `doctor:${existing.doctorId}`, `patient:${existing.patientId}`);
        const current = await tx.appointment.findUniqueOrThrow({ where: { id } });
        if (current.status !== AppointmentStatus.SCHEDULED) throw new ConflictException('Only scheduled appointments can be updated');
        const startsAt = input.startsAt ?? current.startsAt.toISOString();
        const endsAt = input.endsAt ?? current.endsAt.toISOString();
        const { start, end } = this.parseInterval(startsAt, endsAt);
        await this.activeDoctor(tx, current.doctorId);
        await this.activePatient(tx, current.patientId);
        const scheduleId = await this.ensureAvailable(tx, current.patientId, current.doctorId, start, end, input.scheduleId === undefined ? current.scheduleId : input.scheduleId, id);
        return toAppointment(await tx.appointment.update({ where: { id }, data: {
          startsAt: start, endsAt: end, scheduleId, updatedById: actorId,
          ...('reason' in input && input.reason !== undefined ? { reason: input.reason?.trim() || null } : {}),
        } }));
      });
    } catch (error) {
      if (prismaCode(error, 'P2002') || prismaCode(error, 'P2034')) throw new ConflictException('Rescheduling conflict; retry');
      throw error;
    }
  }

  async transition(id: string, next: Extract<AppointmentStatus, 'CANCELLED' | 'NO_SHOW'>, actorId: string, cancellationReason?: string): Promise<AppointmentResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.appointment.findUnique({ where: { id } });
      if (!existing) throw new NotFoundException('Appointment not found');
      await this.locks(tx, `doctor:${existing.doctorId}`, `patient:${existing.patientId}`);
      const current = await tx.appointment.findUniqueOrThrow({ where: { id } });
      if (next === AppointmentStatus.NO_SHOW && current.endsAt > new Date()) throw new ConflictException('Cannot mark no-show before the appointment has ended');
      const result = await tx.appointment.updateMany({ where: { id, status: AppointmentStatus.SCHEDULED }, data: { status: next, updatedById: actorId, ...(next === AppointmentStatus.CANCELLED ? { cancellationReason: cancellationReason?.trim() || null } : {}) } });
      if (!result.count) throw new ConflictException('Only scheduled appointments can be cancelled or marked no-show');
      return toAppointment(await tx.appointment.findUniqueOrThrow({ where: { id } }));
    });
  }

  async createSchedule(input: CreateScheduleDto): Promise<ScheduleResponseDto> {
    if (input.startMinute >= input.endMinute) throw new BadRequestException('startMinute must precede endMinute');
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.locks(tx, `doctor:${input.doctorId}`);
        await this.activeDoctor(tx, input.doctorId);
        const clash = await tx.doctorSchedule.findFirst({ where: { doctorId: input.doctorId, dayOfWeek: input.dayOfWeek, isActive: true, startMinute: { lt: input.endMinute }, endMinute: { gt: input.startMinute } } });
        if (clash) throw new ConflictException('Doctor schedule overlaps');
        return toSchedule(await tx.doctorSchedule.create({ data: input }));
      });
    } catch (error) {
      if (prismaCode(error, 'P2002')) throw new ConflictException('Duplicate doctor schedule');
      throw error;
    }
  }

  async listSchedules(query: ListSchedulesQueryDto, actor: StaffProfileDto): Promise<ScheduleResponseDto[]> {
    if (actor.role === StaffRole.DOCTOR && query.doctorId && query.doctorId !== actor.id) throw new ForbiddenException('Own schedule only');
    const rows = await this.prisma.doctorSchedule.findMany({ where: { doctorId: actor.role === StaffRole.DOCTOR ? actor.id : query.doctorId, dayOfWeek: query.dayOfWeek }, orderBy: [{ dayOfWeek: 'asc' }, { startMinute: 'asc' }] });
    return rows.map(toSchedule);
  }

  async updateSchedule(id: string, input: UpdateScheduleDto): Promise<ScheduleResponseDto> {
    if (!Object.keys(input).length) throw new BadRequestException('Provide an update field');
    try {
      return await this.prisma.$transaction(async (tx) => {
      const old = await tx.doctorSchedule.findUnique({ where: { id } });
      if (!old) throw new NotFoundException('Doctor schedule not found');
      await this.locks(tx, `doctor:${old.doctorId}`);
      const row = await tx.doctorSchedule.findUniqueOrThrow({ where: { id } });
      const dayOfWeek = input.dayOfWeek ?? row.dayOfWeek, startMinute = input.startMinute ?? row.startMinute, endMinute = input.endMinute ?? row.endMinute;
      const isActive = input.isActive ?? row.isActive;
      if (startMinute >= endMinute) throw new BadRequestException('startMinute must precede endMinute');
      if (isActive) {
        await this.activeDoctor(tx, row.doctorId);
        const clash = await tx.doctorSchedule.findFirst({ where: { id: { not: id }, doctorId: row.doctorId, dayOfWeek, isActive: true, startMinute: { lt: endMinute }, endMinute: { gt: startMinute } } });
        if (clash) throw new ConflictException('Doctor schedule overlaps');
      }
      const booked = await tx.appointment.findMany({ where: { scheduleId: id, status: { in: ACTIVE_STATUSES } }, select: { startsAt: true, endsAt: true } });
      if (booked.some((appointment) => !isActive || localParts(appointment.startsAt).day !== dayOfWeek || localParts(appointment.startsAt).minute < startMinute || localParts(appointment.endsAt).minute > endMinute)) {
        throw new ConflictException('Schedule change would invalidate existing bookings');
      }
      return toSchedule(await tx.doctorSchedule.update({ where: { id }, data: { dayOfWeek, startMinute, endMinute, isActive } }));
      });
    } catch (error) {
      if (prismaCode(error, 'P2002')) throw new ConflictException('Duplicate doctor schedule');
      throw error;
    }
  }

  async availability(doctorId: string, date: string, actor: StaffProfileDto): Promise<AvailabilityResponseDto> {
    if (actor.role === StaffRole.DOCTOR && actor.id !== doctorId) throw new ForbiddenException('Own availability only');
    const { start, end, day } = localDateBounds(date);
    const doctor = await this.prisma.user.findUnique({ where: { id: doctorId }, select: { role: true, isActive: true } });
    if (!doctor) throw new NotFoundException('Doctor not found');
    if (!doctor.isActive || doctor.role !== 'DOCTOR') throw new ConflictException('Doctor is unavailable');
    const [schedules, booked] = await this.prisma.$transaction([
      this.prisma.doctorSchedule.findMany({ where: { doctorId, dayOfWeek: day, isActive: true } }),
      this.prisma.appointment.findMany({ where: { doctorId, startsAt: { lt: end }, endsAt: { gt: start }, status: { in: ACTIVE_STATUSES } }, select: { startsAt: true, endsAt: true } }),
    ]);
    const slots: string[] = [];
    for (const schedule of schedules) for (let minute = schedule.startMinute; minute + 30 <= schedule.endMinute; minute += 30) {
      const slot = new Date(start.getTime() + minute * 60_000);
      if (!booked.some((appointment) => appointment.startsAt < new Date(slot.getTime() + 30 * 60_000) && appointment.endsAt > slot)) slots.push(slot.toISOString());
    }
    return { doctorId, date, slots: [...new Set(slots)].sort() };
  }
}
