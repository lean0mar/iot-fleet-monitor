import { HttpStatus } from '@nestjs/common';
import type { IRetryPolicy } from '@api/common/interfaces/index.js';

export const LAST_SEEN_THROTTLE_MS = 10_000;
export const LAST_SEEN_TRACKED_MAX_DEVICES = 10_000;
export const DEVICE_IDENTITY_CACHE_TTL_MS = 60_000;
export const DEVICE_IDENTITY_NEGATIVE_CACHE_TTL_MS = 5_000;
export const DEVICE_IDENTITY_CACHE_MAX_ENTRIES = 10_000;

export const PRESENCE_UPDATE_RETRY: IRetryPolicy = { attempts: 5, baseDelayMs: 200 };

export const DEVICES_MESSAGES = {
  UNKNOWN_TOPIC: (topic: string): string => `Dropped message on unexpected topic ${topic}`,
  INVALID_STATUS: (topic: string): string => `Dropped invalid status payload on ${topic}`,
  UNKNOWN_DEVICE: (tenant: string, deviceId: string): string =>
    `Dropped message from unprovisioned device ${tenant}/${deviceId}`,
  PRESENCE_CHANGED: (deviceId: string, online: boolean): string =>
    `Device ${deviceId} is now ${online ? 'online' : 'offline'}`,
  PRESENCE_UPDATE_FAILED: (deviceId: string, attempts: number): string =>
    `Gave up storing the presence of ${deviceId} after ${attempts} attempts`,
  MARK_SEEN_FAILED: (deviceId: string): string => `Could not update the last seen time of ${deviceId}`,
} as const;

export const DEVICES_ERRORS = {
  NOT_FOUND: { status: HttpStatus.NOT_FOUND, code: 'DEVICE_NOT_FOUND', message: 'Device not found' },
} as const;
