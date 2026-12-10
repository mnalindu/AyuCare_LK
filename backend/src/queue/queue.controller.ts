import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { StaffProfileDto } from '../auth/dto/login-response.dto';
import { Public } from '../auth/public.decorator';
import { Roles } from '../auth/roles.decorator';
import { StaffRole } from '../auth/roles';
import { ListQueueDto, QueueEntryDto, QueueListDto, QueueScopeDto, WaitingRoomDto, WalkInDto } from './dto/queue.dto';
import { QueueService } from './queue.service';

const readers = [StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST, StaffRole.DOCTOR];
const operators = [StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST, StaffRole.DOCTOR];

@ApiTags('Queue')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid bearer token' })
@ApiForbiddenResponse({ description: 'Insufficient role or wrong doctor' })
@ApiBadRequestResponse({ description: 'Invalid input' })
@ApiConflictResponse({ description: 'Invalid queue transition or duplicate check-in' })
@Roles(...readers)
@Controller('queue')
export class QueueController {
  constructor(private readonly queue: QueueService) {}

  @Post('walk-ins') @Roles(StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST)
  @ApiOperation({ summary: 'Approve and check in a walk-in; creates linked provisional appointment' }) @ApiCreatedResponse({ type: QueueEntryDto })
  walkIn(@Body() input: WalkInDto, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.walkIn(input, actor.id); }

  @Post('call-next') @HttpCode(200) @Roles(...operators)
  @ApiOperation({ summary: 'Atomically call the next eligible patient; one active call/consultation per doctor' }) @ApiOkResponse({ type: QueueEntryDto }) @ApiNotFoundResponse()
  callNext(@Body() input: QueueScopeDto, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.callNext(input.doctorId, input.date, actor); }

  @Get() @ApiOperation({ summary: 'Search, filter and paginate staff queue entries' }) @ApiOkResponse({ type: QueueListDto })
  list(@Query() input: ListQueueDto, @CurrentUser() actor: StaffProfileDto): Promise<QueueListDto> { return this.queue.list(input, actor); }

  @Get(':id') @ApiOperation({ summary: 'Get a queue entry; doctors see their own only' }) @ApiOkResponse({ type: QueueEntryDto }) @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.findOne(id, actor); }

  @Post(':id/call') @HttpCode(200) @Roles(...operators) @ApiOperation({ summary: 'Call a selected waiting patient' }) @ApiOkResponse({ type: QueueEntryDto })
  call(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'call', actor); }

  @Post(':id/start') @HttpCode(200) @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Start consultation and create timing record' }) @ApiOkResponse({ type: QueueEntryDto })
  start(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'start', actor); }

  @Post(':id/complete') @HttpCode(200) @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Complete consultation and record its duration' }) @ApiOkResponse({ type: QueueEntryDto })
  complete(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'complete', actor); }

  @Post(':id/skip') @HttpCode(200) @Roles(...operators) @ApiOperation({ summary: 'Skip a waiting or called patient' }) @ApiOkResponse({ type: QueueEntryDto })
  skip(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'skip', actor); }

  @Post(':id/requeue') @HttpCode(200) @Roles(...operators) @ApiOperation({ summary: 'Return a skipped patient to the end of the queue' }) @ApiOkResponse({ type: QueueEntryDto })
  requeue(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'requeue', actor); }

  @Post(':id/cancel') @HttpCode(200) @Roles(...operators) @ApiOperation({ summary: 'Cancel a queue entry and its appointment' }) @ApiOkResponse({ type: QueueEntryDto })
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'cancel', actor); }

  @Post(':id/recalculate') @HttpCode(200) @Roles(...operators) @ApiOperation({ summary: 'Refresh estimated waiting times for this doctor/date' }) @ApiOkResponse({ type: QueueEntryDto })
  recalculate(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.change(id, 'recalculate', actor); }
}

@ApiTags('Queue')
@ApiBearerAuth()
@Roles(StaffRole.SUPER_ADMIN, StaffRole.CLINIC_ADMIN, StaffRole.RECEPTIONIST)
@Controller('appointments')
export class QueueCheckInController {
  constructor(private readonly queue: QueueService) {}
  @Post(':id/check-in') @ApiOperation({ summary: 'Check in a scheduled appointment on its Asia/Colombo date' }) @ApiCreatedResponse({ type: QueueEntryDto })
  checkIn(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto): Promise<QueueEntryDto> { return this.queue.checkIn(id, actor.id); }
}

@ApiTags('Waiting room')
@Controller('waiting-room')
export class WaitingRoomController {
  constructor(private readonly queue: QueueService) {}
  @Public() @Get() @ApiOperation({ summary: 'Privacy-safe queue numbers and estimated waits only' }) @ApiOkResponse({ type: WaitingRoomDto })
  show(@Query() query: QueueScopeDto): Promise<WaitingRoomDto> { return this.queue.waitingRoom(query.doctorId, query.date); }
}
