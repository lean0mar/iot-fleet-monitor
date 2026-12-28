import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { LIVE_EVENTS, type LiveEvent } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { IReadingStoredEvent } from '@api/common/interfaces/index.js';
import type {
  AlertChangedEvent,
  CommandChangedEvent,
  PresenceChangedEvent,
} from '@api/common/types/domain-events.types.js';
import { LIVE_MESSAGES } from '../constants/live.constants.js';
import { LiveBusService } from '../services/live-bus.service.js';

@Injectable()
export class LiveListener {
  private readonly logger = new Logger(LiveListener.name);

  constructor(private readonly liveBusService: LiveBusService) {}

  @OnEvent(DOMAIN_EVENTS.ReadingStored)
  onReading(reading: IReadingStoredEvent): void {
    if (!reading.isLatest) return;
    const { deviceId, metric, value, recordedAt } = reading;
    this.publish({ type: LIVE_EVENTS.Reading, data: { deviceId, metric, value, recordedAt } });
  }

  @OnEvent(DOMAIN_EVENTS.PresenceChanged)
  onPresence(presence: PresenceChangedEvent): void {
    this.publish({ type: LIVE_EVENTS.Presence, data: presence });
  }

  @OnEvent(DOMAIN_EVENTS.AlertOpened)
  onAlertOpened(alert: AlertChangedEvent): void {
    this.publish({ type: LIVE_EVENTS.AlertOpened, data: alert });
  }

  @OnEvent(DOMAIN_EVENTS.AlertClosed)
  onAlertClosed(alert: AlertChangedEvent): void {
    this.publish({ type: LIVE_EVENTS.AlertClosed, data: alert });
  }

  @OnEvent(DOMAIN_EVENTS.CommandChanged)
  onCommandChanged(command: CommandChangedEvent): void {
    this.publish({ type: LIVE_EVENTS.CommandChanged, data: command });
  }

  private publish(event: LiveEvent): void {
    this.liveBusService.publish(event).catch((error: unknown) => {
      this.logger.error(LIVE_MESSAGES.PUBLISH_FAILED(event.type), error);
    });
  }
}
