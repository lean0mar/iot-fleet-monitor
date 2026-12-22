import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller.js';
import { AlertsService } from './alerts.service.js';
import { AlertsListener } from './listeners/alerts.listener.js';
import { AlertsRepository } from './repository/alerts.repository.js';

@Module({
  controllers: [AlertsController],
  providers: [AlertsService, AlertsRepository, AlertsListener],
  exports: [AlertsService],
})
export class AlertsModule {}
