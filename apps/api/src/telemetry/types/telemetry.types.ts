import type { Metric } from '@fleet/contracts';

export type ReadingJob = {
  tenant: string;
  deviceId: string;
  metric: Metric;
  msgId: string;
  ts: number;
  value: number;
  unit: string | null;
};

export type ReadingCreateData = {
  deviceId: string;
  msgId: string;
  metric: Metric;
  value: number;
  unit: string | null;
  recordedAt: Date;
};

export type StoredReadingResult = {
  insertedCount: number;
  latestAffectedRows: number;
  latestRecordedAt: Date | null;
};

export type StoreReadingFacts = {
  inserted: boolean;
  latestUpdated: boolean;
  latestRecordedAt: Date | null;
};

export type ReadingBucket = {
  t: Date;
  avg: number;
  min: number;
  max: number;
  count: number;
};

export type DeviceReadingBucket = {
  deviceId: string;
  t: Date | null;
  avg: number | null;
  min: number | null;
  max: number | null;
  count: number;
};

export type ReadingCount = {
  count: number;
};

export type WindowResolution = {
  windowSeconds: number;
  bucketSeconds: number;
};
