import type { CommandName } from './device-payloads.js';
import type { DeviceKind, IThresholdRule, Metric } from './fleet.js';
import type { AlertKind } from './thresholds.js';
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from './time.js';

export interface ILatestReading {
  value: number;
  recordedAt: string;
}

export interface IDeviceResponse {
  id: string;
  tenant: string;
  name: string;
  location: string;
  kind: DeviceKind;
  online: boolean;
  statusChangedAt: string | null;
  lastSeenAt: string | null;
  telemetryIntervalMs: number;
  latest: Partial<Record<Metric, ILatestReading>>;
  rules: IThresholdRule[];
  openAlerts: number;
}

export const READING_WINDOWS = {
  FifteenMinutes: '15m',
  OneHour: '1h',
  OneDay: '24h',
} as const;
export type ReadingWindow = (typeof READING_WINDOWS)[keyof typeof READING_WINDOWS];

export const READING_WINDOW_MS: Readonly<Record<ReadingWindow, number>> = {
  [READING_WINDOWS.FifteenMinutes]: 15 * MS_PER_MINUTE,
  [READING_WINDOWS.OneHour]: MS_PER_HOUR,
  [READING_WINDOWS.OneDay]: MS_PER_DAY,
};

export interface IReadingPoint {
  t: string;
  avg: number;
  min: number;
  max: number;
  count: number;
}

export interface IReadingSeriesResponse {
  deviceId: string;
  metric: Metric;
  window: ReadingWindow;
  bucketSeconds: number;
  points: IReadingPoint[];
}

export interface IFleetReadingsResponse {
  metric: Metric;
  window: ReadingWindow;
  bucketSeconds: number;
  series: Record<string, IReadingPoint[]>;
}

export const ALERT_STATUS = { Open: 'open', Closed: 'closed' } as const;
export type AlertStatus = (typeof ALERT_STATUS)[keyof typeof ALERT_STATUS];

export interface IAlertResponse {
  id: string;
  deviceId: string;
  deviceName: string;
  metric: Metric;
  kind: AlertKind;
  status: AlertStatus;
  threshold: number;
  peakValue: number;
  lastValue: number;
  openedAt: string;
  closedAt: string | null;
}

export const COMMAND_STATUS = { Pending: 'pending', Done: 'done', Failed: 'failed', Expired: 'expired' } as const;
export type CommandStatus = (typeof COMMAND_STATUS)[keyof typeof COMMAND_STATUS];

export interface ICommandResponse {
  id: string;
  deviceId: string;
  name: CommandName;
  intervalMs: number | null;
  status: CommandStatus;
  reason: string | null;
  sentBy: string | null;
  issuedAt: string;
  resolvedAt: string | null;
}

export const NOTIFICATION_EVENTS = { AlertOpened: 'alert-opened', AlertClosed: 'alert-closed' } as const;
export type NotificationEvent = (typeof NOTIFICATION_EVENTS)[keyof typeof NOTIFICATION_EVENTS];

export interface IFailedNotificationResponse {
  id: string;
  event: NotificationEvent;
  deviceId: string;
  deviceName: string;
  attempts: number;
  reason: string;
  failedAt: string;
}

export interface IRetriedNotificationsResponse {
  retried: number;
}

export interface ISessionResponse {
  username: string | null;
  expiresAt: string | null;
}

export interface IFleetSummaryResponse {
  devices: number;
  online: number;
  openAlerts: number;
  resolvedAlerts: number;
  readingsLastMinute: number;
}

export interface IPaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IApiErrorResponse {
  statusCode: number;
  code: string;
  message: string;
  correlationId?: string;
}
