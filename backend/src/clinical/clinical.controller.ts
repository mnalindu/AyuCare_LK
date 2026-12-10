import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { StaffProfileDto } from '../auth/dto/login-response.dto';
import { Roles } from '../auth/roles.decorator';
import { StaffRole } from '../auth/roles';
import { ClinicalFieldsDto, CreateEncounterDto, CreatePrescriptionDto, EncounterResponseDto, MedicalHistoryDto, PrescriptionItemDto, PrescriptionResponseDto, UpdatePrescriptionDto, UpdatePrescriptionItemDto } from './clinical.dto';
import { ClinicalService } from './clinical.service';

@ApiTags('Clinical') @ApiBearerAuth() @Roles(StaffRole.DOCTOR) @Controller('doctors/me/patients')
export class DoctorPatientsController {
  constructor(private readonly clinical: ClinicalService) {}
  @Get() @ApiOperation({ summary: 'List patients assigned to the authenticated doctor' }) @ApiOkResponse({ description: 'Assigned patient summaries only' })
  list(@CurrentUser() actor: StaffProfileDto) { return this.clinical.assignedPatients(actor); }
}
@ApiTags('Clinical') @ApiBearerAuth() @Roles(StaffRole.DOCTOR) @Controller('patients')
export class MedicalHistoryController {
  constructor(private readonly clinical: ClinicalService) {}
  @Get(':id/medical-history') @ApiOperation({ summary: 'Read assigned patient medical history' }) @ApiOkResponse()
  list(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.history(id, actor); }
  @Post(':id/medical-history') @ApiOperation({ summary: 'Record assigned patient medical history' }) @ApiCreatedResponse()
  create(@Param('id', ParseUUIDPipe) id: string, @Body() input: MedicalHistoryDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.addHistory(id, input, actor); }
}
@ApiTags('Clinical') @ApiBearerAuth() @Roles(StaffRole.DOCTOR) @Controller('appointments')
export class EncounterStartController {
  constructor(private readonly clinical: ClinicalService) {}
  @Post(':id/encounter') @ApiOperation({ summary: 'Start a called or active consultation and create its encounter' }) @ApiCreatedResponse({ type: EncounterResponseDto })
  start(@Param('id', ParseUUIDPipe) id: string, @Body() input: CreateEncounterDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.start(id, input, actor); }
}
@ApiTags('Clinical') @ApiBearerAuth() @Roles(StaffRole.DOCTOR) @Controller('encounters')
export class EncountersController {
  constructor(private readonly clinical: ClinicalService) {}
  @Get(':id') @ApiOperation({ summary: 'Get assigned doctor encounter' }) @ApiOkResponse({ type: EncounterResponseDto })
  get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.findOne(id, actor); }
  @Patch(':id') @ApiOperation({ summary: 'Edit open consultation findings and diagnosis' }) @ApiOkResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: ClinicalFieldsDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.update(id, input, actor); }
  @Post(':id/sign') @HttpCode(200) @ApiOperation({ summary: 'Sign an open encounter' }) @ApiOkResponse()
  sign(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.sign(id, actor); }
  @Post(':id/complete') @HttpCode(200) @ApiOperation({ summary: 'Atomically complete encounter, queue, timing and appointment' }) @ApiOkResponse()
  complete(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.complete(id, actor); }
  @Post(':id/prescriptions') @ApiOperation({ summary: 'Create a draft prescription for an open encounter' }) @ApiCreatedResponse({ type: PrescriptionResponseDto })
  createPrescription(@Param('id', ParseUUIDPipe) id: string, @Body() input: CreatePrescriptionDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.createPrescription(id, input, actor); }
  @Get(':id/prescriptions') @Roles(StaffRole.DOCTOR, StaffRole.PHARMACIST) @ApiOperation({ summary: 'List own prescriptions; pharmacists see issued only' }) @ApiOkResponse()
  prescriptions(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.listPrescriptions(id, actor); }
}
@ApiTags('Prescriptions') @ApiBearerAuth() @Roles(StaffRole.DOCTOR, StaffRole.PHARMACIST) @Controller('prescriptions')
export class PrescriptionsController {
  constructor(private readonly clinical: ClinicalService) {}
  @Get(':id') @ApiOperation({ summary: 'Retrieve own prescription or issued prescription for pharmacist' }) @ApiOkResponse({ type: PrescriptionResponseDto })
  get(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.findPrescription(id, actor); }
  @Get(':id/preview') @ApiOperation({ summary: 'Preview prescription data without dispensing' }) @ApiOkResponse()
  preview(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.preview(id, actor); }
  @Patch(':id') @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Edit draft prescription notes' }) @ApiOkResponse()
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdatePrescriptionDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.updatePrescription(id, input, actor); }
  @Post(':id/items') @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Add item to draft' }) @ApiCreatedResponse()
  addItem(@Param('id', ParseUUIDPipe) id: string, @Body() input: PrescriptionItemDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.addItem(id, input, actor); }
  @Patch(':id/items/:itemId') @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Edit draft item' }) @ApiOkResponse()
  updateItem(@Param('id', ParseUUIDPipe) id: string, @Param('itemId', ParseUUIDPipe) itemId: string, @Body() input: UpdatePrescriptionItemDto, @CurrentUser() actor: StaffProfileDto) { return this.clinical.updateItem(id, itemId, input, actor); }
  @Delete(':id/items/:itemId') @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Remove draft item' }) @ApiOkResponse()
  removeItem(@Param('id', ParseUUIDPipe) id: string, @Param('itemId', ParseUUIDPipe) itemId: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.removeItem(id, itemId, actor); }
  @Post(':id/issue') @HttpCode(200) @Roles(StaffRole.DOCTOR) @ApiOperation({ summary: 'Doctor-authorized finalization; locks prescription against edits' }) @ApiOkResponse()
  issue(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: StaffProfileDto) { return this.clinical.finalize(id, actor); }
}
