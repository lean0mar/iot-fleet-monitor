import type { IAlertResponse, NotificationEvent } from '@fleet/contracts';

export type NotificationJob = {
  event: NotificationEvent;
  alert: IAlertResponse;
};

export type WebhookMessage = NotificationJob & {
  id: string;
  text: string;
  content: string;
};

export type FailedNotificationRecord = NotificationJob & {
  id: string;
  attempts: number;
  reason: string;
  failedAt: Date;
};
