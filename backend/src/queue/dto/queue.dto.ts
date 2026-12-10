import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { QueueStatus } from '../../generated/prisma/enums';

export class WalkInDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() patientId!: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID() doctorId!: string;
}

export class QueueScopeDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() doctorId!: string;
  @ApiProperty({ example: '2027-01-13', description: 'Asia/Colombo local date' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
}

export class ListQueueDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() doctorId?: string;
  @ApiPropertyOptional({ example: '2027-01-13' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) date?: string;
  @ApiPropertyOptional({ enum: QueueStatus }) @IsOptional() @IsEnum(QueueStatus) status?: QueueStatus;
  @ApiPropertyOptional({ minimum: 1, default: 1 }) @Type(() => Number) @IsOptional() @IsInt() @Min(1) page = 1;
  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 }) @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(100) limit = 20;
  @ApiPropertyOptional({ description: 'Patient name, number, or queue number (staff only)' }) @IsOptional() @IsString() @MaxLength(200) search?: string;
}

export class QueuePredictionDto {
  @ApiPropertyOptional({ format: 'date-time', nullable: true }) estimatedStartAt!: string | null;
  @ApiProperty({ minimum: 0 }) estimatedWaitMinutes!: number;
  @ApiProperty({ minimum: 0 }) waitingAhead!: number;
  @ApiProperty({ minimum: 1 }) baselineMinutes!: number;
  @ApiProperty({ minimum: 0 }) activeRemainingMinutes!: number;
  @ApiProperty({ minimum: 0 }) sampleCount!: number;
  @ApiProperty({ enum: ['fallback', 'doctor_median'] }) basis!: string;
  @ApiProperty({ format: 'date-time' }) generatedAt!: string;
  @ApiProperty({ example: true, description: 'Advisory estimate, not a guaranteed appointment time' }) isEstimate!: true;
}

export class QueueEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) appointmentId!: string;
  @ApiProperty({ format: 'uuid' }) patientId!: string;
  @ApiProperty({ format: 'uuid' }) doctorId!: string;
  @ApiProperty({ example: '2027-01-13' }) queueDate!: string;
  @ApiProperty() position!: number;
  @ApiProperty() isWalkIn!: boolean;
  @ApiProperty({ enum: QueueStatus }) status!: QueueStatus;
  @ApiProperty({ format: 'date-time' }) checkedInAt!: string;
  @ApiPropertyOptional({ format: 'date-time', nullable: true }) calledAt!: string | null;
  @ApiPropertyOptional({ format: 'date-time', nullable: true }) consultationStartedAt!: string | null;
  @ApiPropertyOptional({ format: 'date-time', nullable: true }) completedAt!: string | null;
  @ApiPropertyOptional({ format: 'date-time', nullable: true }) cancelledAt!: string | null;
  @ApiPropertyOptional({ type: QueuePredictionDto, nullable: true }) prediction!: QueuePredictionDto | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class QueueListDto {
  @ApiProperty({ type: [QueueEntryDto] }) items!: QueueEntryDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() totalPages!: number;
}

export class WaitingRoomEntryDto {
  @ApiProperty() queueNumber!: number;
  @ApiProperty({ enum: QueueStatus }) status!: QueueStatus;
  @ApiProperty({ minimum: 0 }) estimatedWaitMinutes!: number;
}

export class WaitingRoomDto {
  @ApiProperty({ example: '2027-01-13' }) date!: string;
  @ApiProperty({ type: [WaitingRoomEntryDto] }) entries!: WaitingRoomEntryDto[];
  @ApiProperty({ example: 'Waiting times are estimates, not guaranteed.' }) notice!: string;
}
