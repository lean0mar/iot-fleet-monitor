import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import { AlertsService } from '../alerts.service.js';
import { ALERTS_MESSAGES } from '../constants/alerts.constants.js';

@Injectable()
export class AlertsListener {
  private readonly logger = new Logger(AlertsListener.name);

  constructor(private readonly alertsService: AlertsService) {}

  @OnEvent(DOMAIN_EVENTS.ReadingStored, { promisify: true })
  async onReadingStored(reading: IReadingStoredEvent): Promise<void> {
    try {
      await this.alertsService.evaluate(reading);
    } catch (error) {
      this.logger.error(ALERTS_MESSAGES.EVALUATION_FAILED(reading.deviceId, reading.metric), error);
      throw error;
    }
  }
}
