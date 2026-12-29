import {
  ALERT_KINDS,
  type IAlertResponse,
  METRIC_UNITS,
  MS_PER_HOUR,
  MS_PER_MINUTE,
  MS_PER_SECOND,
  NOTIFICATION_EVENTS,
  type NotificationEvent,
} from '@fleet/contracts';
import type { NotificationJob, WebhookMessage } from '../types/notifications.types.js';

const VALUE_DECIMALS = 1;

const formatDuration = (ms: number): string => {
  if (ms < MS_PER_MINUTE) return `${Math.round(ms / MS_PER_SECOND)} s`;
  if (ms < MS_PER_HOUR) return `${Math.round(ms / MS_PER_MINUTE)} min`;
  return `${Math.floor(ms / MS_PER_HOUR)} h ${Math.floor((ms % MS_PER_HOUR) / MS_PER_MINUTE)} min`;
};

const describeOpened = (alert: IAlertResponse, format: (value: number) => string): string => {
  const side = alert.kind === ALERT_KINDS.High ? 'above' : 'below';
  return `🔴 ${alert.deviceName}: ${alert.metric} at ${format(alert.lastValue)}, ${side} its limit of ${format(alert.threshold)}`;
};

const describeClosed = (alert: IAlertResponse, format: (value: number) => string): string => {
  const duration = Date.parse(alert.closedAt ?? alert.openedAt) - Date.parse(alert.openedAt);
  return `🟢 ${alert.deviceName}: ${alert.metric} back in range after ${formatDuration(duration)}, peak ${format(alert.peakValue)}`;
};

export const buildNotificationId = (event: NotificationEvent, alertId: string): string => `${alertId}-${event}`;

export const buildWebhookMessage = (id: string, { event, alert }: NotificationJob): WebhookMessage => {
  const format = (value: number): string => `${value.toFixed(VALUE_DECIMALS)} ${METRIC_UNITS[alert.metric]}`;
  const text =
    event === NOTIFICATION_EVENTS.AlertOpened ? describeOpened(alert, format) : describeClosed(alert, format);
  return { id, event, text, content: text, alert };
};
