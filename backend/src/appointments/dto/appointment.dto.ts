import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { AppointmentStatus } from '../../generated/prisma/enums';

const offsetDateTime = /(?:Z|[+-]\d{2}:\d{2})$/;

export class CreateAppointmentDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() patientId!: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID() doctorId!: string;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) @IsOptional() @IsUUID() scheduleId?: string | null;
  @ApiProperty({ format: 'date-time', example: '2027-01-13T09:00:00+05:30' }) @IsDateString() @Matches(offsetDateTime) startsAt!: string;
  @ApiProperty({ format: 'date-time', example: '2027-01-13T09:30:00+05:30' }) @IsDateString() @Matches(offsetDateTime) endsAt!: string;
  @ApiPropertyOptional({ maxLength: 500 }) @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

export class UpdateAppointmentDto {
  @ApiPropertyOptional({ format: 'date-time' }) @IsOptional() @IsDateString() @Matches(offsetDateTime) startsAt?: string;
  @ApiPropertyOptional({ format: 'date-time' }) @IsOptional() @IsDateString() @Matches(offsetDateTime) endsAt?: string;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) @IsOptional() @IsUUID() scheduleId?: string | null;
  @ApiPropertyOptional({ maxLength: 500, nullable: true }) @ValidateIf((_object, value) => value !== undefined && value !== null) @IsString() @MaxLength(500) reason?: string | null;
}

export class RescheduleAppointmentDto {
  @ApiProperty({ format: 'date-time' }) @IsDateString() @Matches(offsetDateTime) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) @IsDateString() @Matches(offsetDateTime) endsAt!: string;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) @IsOptional() @IsUUID() scheduleId?: string | null;
}

export class CancelAppointmentDto {
  @ApiPropertyOptional({ maxLength: 500 }) @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

export class ListAppointmentsQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 }) @Type(() => Number) @IsOptional() @IsInt() @Min(1) page = 1;
  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 }) @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(100) limit = 20;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() doctorId?: string;
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() patientId?: string;
  @ApiPropertyOptional({ enum: AppointmentStatus }) @IsOptional() @IsEnum(AppointmentStatus) status?: AppointmentStatus;
  @ApiPropertyOptional({ example: '2027-01-13', description: 'Asia/Colombo local date' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) date?: string;
  @ApiPropertyOptional({ description: 'Reason, patient name, patient number or UUID' }) @IsOptional() @IsString() @MaxLength(200) search?: string;
}

export class AppointmentResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) patientId!: string;
  @ApiProperty({ format: 'uuid' }) doctorId!: string;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) scheduleId!: string | null;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ format: 'date-time' }) endsAt!: string;
  @ApiProperty({ enum: AppointmentStatus }) status!: AppointmentStatus;
  @ApiPropertyOptional({ nullable: true }) reason!: string | null;
  @ApiPropertyOptional({ nullable: true }) cancellationReason!: string | null;
  @ApiProperty({ format: 'uuid' }) createdById!: string;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) updatedById!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class AppointmentListResponseDto {
  @ApiProperty({ type: [AppointmentResponseDto] }) items!: AppointmentResponseDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() totalPages!: number;
}
