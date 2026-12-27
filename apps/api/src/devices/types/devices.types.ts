import type { DeviceKind, IThresholdRule, Metric } from '@fleet/contracts';

export type DeviceIdentity = {
  id: string;
  tenant: string;
};

export type LatestMetricRecord = {
  metric: Metric;
  value: number;
  recordedAt: Date;
};

export type DeviceRecord = {
  id: string;
  tenant: string;
  name: string;
  location: string;
  kind: DeviceKind;
  online: boolean;
  statusChangedAt: Date | null;
  lastSeenAt: Date | null;
  telemetryIntervalMs: number;
  latest: LatestMetricRecord[];
  rules: IThresholdRule[];
  openAlerts: number;
};

export type PresenceCount = {
  total: number;
  online: number;
};

export type PresenceUpdate = {
  tenant: string;
  deviceId: string;
  online: boolean;
  changedAt: Date;
};

export type PresenceData = {
  online: boolean;
  statusChangedAt: Date;
  lastSeenAt?: Date;
};
