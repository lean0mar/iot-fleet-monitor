export const ALERT_RULE_CACHE_TTL_MS = 30_000;
export const ALERT_RULE_CACHE_MAX_ENTRIES = 10_000;

export const ALERTS_MESSAGES = {
  OPENED: (deviceId: string, metric: string, value: number): string =>
    `Alert opened on ${deviceId} ${metric} at ${value}`,
  CLOSED: (deviceId: string, metric: string, value: number): string =>
    `Alert closed on ${deviceId} ${metric} at ${value}`,
  OPENED_CONCURRENTLY: (deviceId: string, metric: string): string =>
    `Alert on ${deviceId} ${metric} was already opened by another worker, updating it instead`,
  EVALUATION_FAILED: (deviceId: string, metric: string): string => `Alert evaluation failed for ${deviceId} ${metric}`,
} as const;
