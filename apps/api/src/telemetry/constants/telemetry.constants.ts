import { MS_PER_DAY, MS_PER_MINUTE, READING_WINDOWS, type ReadingWindow, SECONDS_PER_MINUTE } from '@fleet/contracts';

export const TELEMETRY_QUEUE = 'telemetry';
export const TELEMETRY_PRODUCER_QUEUE = 'TELEMETRY_PRODUCER_QUEUE';
export const STORE_READING_JOB = 'store-reading';
export const TELEMETRY_WORKER_CONCURRENCY = 1;
export const REDIS_READY_STATUS = 'ready';

export const TELEMETRY_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 500 },
  removeOnComplete: { count: 1_000 },
  removeOnFail: { count: 5_000 },
} as const;

export const MAX_FUTURE_SKEW_MS = 5 * MS_PER_MINUTE;
export const MAX_READING_AGE_MS = MS_PER_DAY;

export const ROOT_ISSUE_PATH = '(root)';

export const WINDOW_BUCKET_SECONDS: Readonly<Record<ReadingWindow, number>> = {
  [READING_WINDOWS.FifteenMinutes]: 10,
  [READING_WINDOWS.OneHour]: 30,
  [READING_WINDOWS.OneDay]: 10 * SECONDS_PER_MINUTE,
};

export const TELEMETRY_MESSAGES = {
  UNKNOWN_TOPIC: (topic: string): string => `Dropped telemetry on unexpected topic ${topic}`,
  UNKNOWN_METRIC: (topic: string): string => `Dropped telemetry for an unknown metric on ${topic}`,
  INVALID_PAYLOAD: (topic: string, paths: string): string => `Dropped invalid telemetry on ${topic}: ${paths}`,
  OUT_OF_WINDOW: (topic: string, ts: number): string => `Dropped telemetry with timestamp ${ts} on ${topic}`,
  UNKNOWN_DEVICE: (tenant: string, deviceId: string): string =>
    `Dropped telemetry from unprovisioned device ${tenant}/${deviceId}`,
  DUPLICATE: (deviceId: string, msgId: string): string => `Skipped duplicate ${msgId} from ${deviceId}`,
  QUEUE_UNAVAILABLE: 'Dropped a telemetry reading because the queue is unavailable',
} as const;
