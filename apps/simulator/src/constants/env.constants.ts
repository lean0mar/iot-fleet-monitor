import type { LogLevel } from '@fleet/contracts';

export const MIN_TELEMETRY_INTERVAL_MS = 500;

export const DEFAULT_TELEMETRY_INTERVAL_MS = 2_000;

export const MIN_SCENARIO_CYCLE_SECONDS = 20;

export const DEFAULT_SCENARIO_CYCLE_SECONDS = 180;

export const FAULTS_DISABLED = 0;

export const DEFAULT_DUPLICATE_EVERY = 25;

export const DEFAULT_INVALID_EVERY = FAULTS_DISABLED;

export const DEFAULT_LOG_LEVEL = 'info' satisfies LogLevel;

export const ENV_MESSAGES = {
  Invalid: (details: string): string => `Invalid simulator environment: ${details}`,
} as const;
