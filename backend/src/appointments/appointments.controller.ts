import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { StaffProfileDto } from '../auth/dto/login-response.dto';
import { Roles } from '../auth/roles.decorator';
import { StaffRole } from '../auth/roles';
import { AppointmentsService } from './appointments.service';
import { AppointmentListResponseDto, AppointmentResponseDto, CancelAppointmentDto, CreateAppointmentDto, ListAppointmentsQueryDto, RescheduleAppointmentDto, UpdateAppointmentDto } from './dto/appointment.dto';
import { AvailabilityQueryDto, AvailabilityResponseDto, CreateScheduleDto, ListSchedulesQueryDto, ScheduleResponseDto, UpdateScheduleDto } from './dto/schedule.dto';
import { AppointmentStatus } from '../generated/prisma/enums';

const readers = [StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST, StaffRole.DOCTOR];
const managers = [StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST];

@ApiTags('Appointments')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid bearer token' })
@ApiForbiddenResponse({ description: 'Insufficient role or not assigned doctor' })
@ApiBadRequestResponse({ description: 'Invalid input' })
@ApiConflictResponse({ description: 'Unavailable doctor, overlap or invalid transition' })
@Roles(...readers)
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post() @Roles(...managers)
  @ApiOperation({ summary: 'Book a future appointment in an active Asia/Colombo doctor schedule' })
  @ApiCreatedResponse({ type: AppointmentResponseDto })
  create(@Body() input: CreateAppointmentDto, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentResponseDto> { return this.appointments.create(input, actor.id); }

  @Get() @ApiOperation({ summary: 'Search/filter paginated appointments; doctors see only their own' })
  @ApiOkResponse({ type: AppointmentListResponseDto })
  list(@Query() query: ListAppointmentsQueryDto, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentListResponseDto> { return this.appointments.list(query, actor); }

  @Get(':id') @ApiOperation({ summary: 'Get appointment by UUID' }) @ApiOkResponse({ type: AppointmentResponseDto }) @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentResponseDto> { return this.appointments.findOne(id, actor); }

  @Patch(':id') @Roles(...managers) @ApiOperation({ summary: 'Update a scheduled appointment' }) @ApiOkResponse({ type: AppointmentResponseDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateAppointmentDto, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentResponseDto> { return this.appointments.update(id, input, actor.id); }

  @Post(':id/reschedule') @HttpCode(200) @Roles(...managers) @ApiOperation({ summary: 'Reschedule a scheduled appointment' }) @ApiOkResponse({ type: AppointmentResponseDto })
  reschedule(@Param('id', ParseUUIDPipe) id: string, @Body() input: RescheduleAppointmentDto, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentResponseDto> { return this.appointments.update(id, input, actor.id); }

  @Post(':id/cancel') @HttpCode(200) @Roles(...managers) @ApiOperation({ summary: 'Cancel a scheduled appointment' }) @ApiOkResponse({ type: AppointmentResponseDto })
  cancel(@Param('id', ParseUUIDPipe) id: string, @Body() input: CancelAppointmentDto, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentResponseDto> { return this.appointments.transition(id, AppointmentStatus.CANCELLED, actor.id, input?.reason); }

  @Post(':id/no-show') @HttpCode(200) @Roles(...managers) @ApiOperation({ summary: 'Mark a scheduled appointment as no-show' }) @ApiOkResponse({ type: AppointmentResponseDto })
  noShow(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<AppointmentResponseDto> { return this.appointments.transition(id, AppointmentStatus.NO_SHOW, actor.id); }
}

@ApiTags('Doctor schedules')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid bearer token' })
@ApiForbiddenResponse({ description: 'Insufficient role' })
@ApiBadRequestResponse({ description: 'Invalid schedule/date' })
@ApiConflictResponse({ description: 'Schedule conflict or existing bookings' })
@Roles(...readers)
@Controller('doctor-schedules')
export class DoctorSchedulesController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Get('availability') @ApiOperation({ summary: 'List available 30-minute starts for an Asia/Colombo date' }) @ApiOkResponse({ type: AvailabilityResponseDto })
  availability(@Query() query: AvailabilityQueryDto, @CurrentUser() actor: StaffProfileDto): Promise<AvailabilityResponseDto> { return this.appointments.availability(query.doctorId, query.date, actor); }

  @Get() @ApiOperation({ summary: 'List weekly doctor schedules' }) @ApiOkResponse({ type: [ScheduleResponseDto] })
  list(@Query() query: ListSchedulesQueryDto, @CurrentUser() actor: StaffProfileDto): Promise<ScheduleResponseDto[]> { return this.appointments.listSchedules(query, actor); }

  @Post() @Roles(StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN) @ApiOperation({ summary: 'Create a weekly doctor schedule' }) @ApiCreatedResponse({ type: ScheduleResponseDto })
  create(@Body() input: CreateScheduleDto): Promise<ScheduleResponseDto> { return this.appointments.createSchedule(input); }

  @Patch(':id') @Roles(StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN) @ApiOperation({ summary: 'Update a weekly schedule without invalidating bookings' }) @ApiOkResponse({ type: ScheduleResponseDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateScheduleDto): Promise<ScheduleResponseDto> { return this.appointments.updateSchedule(id, input); }
}
