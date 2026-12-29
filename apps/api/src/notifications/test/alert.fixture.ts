import { ALERT_KINDS, ALERT_STATUS, type IAlertResponse, METRICS } from '@fleet/contracts';

export const OPEN_ALERT: IAlertResponse = {
  id: '0193c000-0000-7000-8000-000000000001',
  deviceId: 'cold-room-03',
  deviceName: 'Cold room 3',
  metric: METRICS.Temperature,
  kind: ALERT_KINDS.High,
  status: ALERT_STATUS.Open,
  threshold: 8,
  peakValue: 8.73,
  lastValue: 8.73,
  openedAt: '2026-12-28T10:00:00.000Z',
  closedAt: null,
};

export const CLOSED_ALERT: IAlertResponse = {
  ...OPEN_ALERT,
  status: ALERT_STATUS.Closed,
  peakValue: 10.71,
  lastValue: 7.2,
  closedAt: '2026-12-28T10:00:40.000Z',
};
