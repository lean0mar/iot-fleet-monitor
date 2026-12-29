import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { SessionsModule } from '@api/sessions/sessions.module.js';
import { NOTIFICATIONS_QUEUE } from './constants/notifications.constants.js';
import { NotificationsListener } from './listeners/notifications.listener.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationsProcessor } from './processors/notifications.processor.js';
import { WebhookService } from './services/index.js';

@Module({
  imports: [SessionsModule, BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE })],
  controllers: [NotificationsController],
  providers: [NotificationsService, WebhookService, NotificationsProcessor, NotificationsListener],
})
export class NotificationsModule {}
