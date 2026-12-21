import { Module } from '@nestjs/common';
import { QueueModule } from '../queue/queue.module';
import { ClinicalService } from './clinical.service';
import { DoctorPatientsController, MedicalHistoryController, EncounterStartController, EncountersController, PrescriptionsController } from './clinical.controller';

@Module({ imports: [QueueModule], controllers: [DoctorPatientsController, MedicalHistoryController, EncounterStartController, EncountersController, PrescriptionsController], providers: [ClinicalService] })
export class ClinicalModule {}
