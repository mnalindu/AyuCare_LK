import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsObject, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class ClinicalFieldsDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) complaints?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(10000) notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) findings?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) diagnosis?: string;
  @ApiPropertyOptional({ type: 'object', additionalProperties: true }) @IsOptional() @IsObject() observations?: Record<string, string | number | boolean>;
  @ApiPropertyOptional({ type: 'object', additionalProperties: true }) @IsOptional() @IsObject() vitalSigns?: Record<string, number>;
}
export class CreateEncounterDto extends ClinicalFieldsDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUID() queueEntryId?: string;
}
export class MedicalHistoryDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(5000) summary!: string;
}
export class PrescriptionItemDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) medicineName!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) strength?: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(100) dose!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) route?: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(100) frequency!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(365) durationDays?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) quantity?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) instructions?: string;
}
export class CreatePrescriptionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) notes?: string;
  @ApiPropertyOptional({ type: [PrescriptionItemDto] }) @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => PrescriptionItemDto) items?: PrescriptionItemDto[];
}
export class UpdatePrescriptionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}
export class UpdatePrescriptionItemDto extends PrescriptionItemDto {}

export class EncounterResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) appointmentId!: string;
  @ApiProperty({ format: 'uuid' }) patientId!: string;
  @ApiProperty({ format: 'uuid' }) doctorId!: string;
  @ApiProperty({ enum: ['OPEN', 'SIGNED', 'CANCELLED'] }) status!: string;
  @ApiPropertyOptional() complaints!: string | null;
  @ApiPropertyOptional() notes!: string | null;
  @ApiPropertyOptional() findings!: string | null;
  @ApiPropertyOptional() diagnosis!: string | null;
  @ApiPropertyOptional({ type: 'object', additionalProperties: true }) observations!: object | null;
  @ApiPropertyOptional({ type: 'object', additionalProperties: true }) vitalSigns!: object | null;
  @ApiProperty({ format: 'date-time' }) startedAt!: string;
  @ApiPropertyOptional({ format: 'date-time' }) endedAt!: string | null;
  @ApiPropertyOptional({ format: 'date-time' }) signedAt!: string | null;
}
export class PrescriptionResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) encounterId!: string;
  @ApiProperty({ format: 'uuid' }) patientId!: string;
  @ApiProperty({ format: 'uuid' }) doctorId!: string;
  @ApiProperty({ enum: ['DRAFT', 'ISSUED', 'CANCELLED'] }) status!: string;
  @ApiPropertyOptional() notes!: string | null;
  @ApiProperty({ type: [PrescriptionItemDto] }) items!: PrescriptionItemDto[];
  @ApiPropertyOptional({ format: 'date-time' }) issuedAt!: string | null;
  @ApiPropertyOptional({ format: 'uuid' }) authoredById!: string | null;
  @ApiPropertyOptional({ format: 'uuid' }) finalizedById!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
