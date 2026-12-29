import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NOTIFICATION_EVENTS, type NotificationEvent } from '@fleet/contracts';
import { DOMAIN_EVENTS } from '@api/common/constants/index.js';
import type { AlertChangedEvent } from '@api/common/types/domain-events.types.js';
import { NOTIFICATIONS_MESSAGES } from '../constants/notifications.constants.js';
import { NotificationsService } from '../notifications.service.js';
import { buildNotificationId } from '../utils/notifications.utils.js';

@Injectable()
export class NotificationsListener {
  private readonly logger = new Logger(NotificationsListener.name);

  constructor(private readonly notificationsService: NotificationsService) {}

  @OnEvent(DOMAIN_EVENTS.AlertOpened)
  onAlertOpened(alert: AlertChangedEvent): void {
    this.enqueue(NOTIFICATION_EVENTS.AlertOpened, alert);
  }

  @OnEvent(DOMAIN_EVENTS.AlertClosed)
  onAlertClosed(alert: AlertChangedEvent): void {
    this.enqueue(NOTIFICATION_EVENTS.AlertClosed, alert);
  }

  private enqueue(event: NotificationEvent, alert: AlertChangedEvent): void {
    this.notificationsService.enqueue({ event, alert }).catch((error: unknown) => {
      this.logger.error(NOTIFICATIONS_MESSAGES.QUEUE_FAILED(buildNotificationId(event, alert.id)), error);
    });
  }
}
