import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsUUID, Matches, Max, Min } from 'class-validator';

export class CreateScheduleDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() doctorId!: string;
  @ApiProperty({ minimum: 0, maximum: 6, description: 'Sunday=0; Asia/Colombo' }) @IsInt() @Min(0) @Max(6) dayOfWeek!: number;
  @ApiProperty({ minimum: 0, maximum: 1439 }) @IsInt() @Min(0) @Max(1439) startMinute!: number;
  @ApiProperty({ minimum: 1, maximum: 1440 }) @IsInt() @Min(1) @Max(1440) endMinute!: number;
}

export class UpdateScheduleDto {
  @ApiPropertyOptional({ minimum: 0, maximum: 6 }) @IsOptional() @IsInt() @Min(0) @Max(6) dayOfWeek?: number;
  @ApiPropertyOptional({ minimum: 0, maximum: 1439 }) @IsOptional() @IsInt() @Min(0) @Max(1439) startMinute?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 1440 }) @IsOptional() @IsInt() @Min(1) @Max(1440) endMinute?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

export class ListSchedulesQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() doctorId?: string;
  @ApiPropertyOptional({ minimum: 0, maximum: 6 }) @Type(() => Number) @IsOptional() @IsInt() @Min(0) @Max(6) dayOfWeek?: number;
}

export class AvailabilityQueryDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID() doctorId!: string;
  @ApiProperty({ example: '2027-01-13', description: 'Asia/Colombo local date' }) @Matches(/^\d{4}-\d{2}-\d{2}$/) date!: string;
}

export class ScheduleResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) doctorId!: string;
  @ApiProperty() dayOfWeek!: number;
  @ApiProperty() startMinute!: number;
  @ApiProperty() endMinute!: number;
  @ApiProperty() isActive!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
}

export class AvailabilityResponseDto {
  @ApiProperty({ format: 'uuid' }) doctorId!: string;
  @ApiProperty({ example: '2027-01-13' }) date!: string;
  @ApiProperty({ description: '30-minute available starts in UTC', type: [String] }) slots!: string[];
}
