import { MS_PER_SECOND, READING_WINDOW_MS, type ReadingWindow } from '@fleet/contracts';
import type { z } from 'zod';
import {
  MAX_FUTURE_SKEW_MS,
  MAX_READING_AGE_MS,
  ROOT_ISSUE_PATH,
  WINDOW_BUCKET_SECONDS,
} from '../constants/telemetry.constants.js';
import type { StoreReadingFacts, StoredReadingResult, WindowResolution } from '../types/telemetry.types.js';

export const isWithinAcceptedWindow = (ts: number, now: number): boolean =>
  ts <= now + MAX_FUTURE_SKEW_MS && ts >= now - MAX_READING_AGE_MS;

export const collectIssuePaths = (error: z.ZodError): string =>
  error.issues.map((issue) => issue.path.join('.') || ROOT_ISSUE_PATH).join(', ');

export const buildReadingJobId = (deviceId: string, msgId: string): string => `${deviceId}.${msgId}`;

export const toResolution = (window: ReadingWindow): WindowResolution => ({
  windowSeconds: READING_WINDOW_MS[window] / MS_PER_SECOND,
  bucketSeconds: WINDOW_BUCKET_SECONDS[window],
});

export const toStoreReadingFacts = (result: StoredReadingResult): StoreReadingFacts => ({
  inserted: result.insertedCount === 1,
  latestUpdated: result.latestAffectedRows === 1,
  latestRecordedAt: result.latestRecordedAt,
});
