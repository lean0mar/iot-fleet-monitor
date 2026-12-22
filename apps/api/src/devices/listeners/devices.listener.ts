import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import { DEVICES_MESSAGES } from '../constants/devices.constants.js';
import { DevicePresenceService } from '../services/index.js';

@Injectable()
export class DevicesListener {
  private readonly logger = new Logger(DevicesListener.name);

  constructor(private readonly devicePresenceService: DevicePresenceService) {}

  @OnEvent(DOMAIN_EVENTS.ReadingStored, { promisify: true })
  async onReadingStored(reading: IReadingStoredEvent): Promise<void> {
    try {
      await this.devicePresenceService.markSeen(reading.deviceId, new Date(reading.recordedAt));
    } catch (error) {
      this.logger.error(DEVICES_MESSAGES.MARK_SEEN_FAILED(reading.deviceId), error);
    }
  }
}
