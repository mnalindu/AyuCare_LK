import { Module } from '@nestjs/common';
import { AppointmentsController, DoctorSchedulesController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';

@Module({ controllers: [AppointmentsController, DoctorSchedulesController], providers: [AppointmentsService] })
export class AppointmentsModule {}
