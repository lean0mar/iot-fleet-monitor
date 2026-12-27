import type { AlertKind, AlertStatus, Metric, THRESHOLD_ACTIONS, ThresholdDecision } from '@fleet/contracts';

export type OpenDecision = Extract<ThresholdDecision, { action: typeof THRESHOLD_ACTIONS.Open }>;

export type AlertCreateData = {
  deviceId: string;
  metric: Metric;
  kind: AlertKind;
  threshold: number;
  value: number;
  openedAt: Date;
};

export type AlertRecord = {
  id: string;
  deviceId: string;
  deviceName: string;
  metric: Metric;
  kind: AlertKind;
  threshold: number;
  peakValue: number;
  lastValue: number;
  openedAt: Date;
  closedAt: Date | null;
};

export type AlertsFilter = {
  status: AlertStatus;
  deviceId?: string;
};
