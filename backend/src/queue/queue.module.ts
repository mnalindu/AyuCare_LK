import { Module } from '@nestjs/common';
import { QueueCheckInController, QueueController, WaitingRoomController } from './queue.controller';
import { QueueService } from './queue.service';

@Module({ controllers: [QueueController, QueueCheckInController, WaitingRoomController], providers: [QueueService], exports: [QueueService] })
export class QueueModule {}
