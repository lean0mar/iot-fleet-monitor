export const NOTIFICATIONS_QUEUE = 'alert-notifications';
export const SEND_NOTIFICATION_JOB = 'send-notification';
export const NOTIFICATIONS_WORKER_CONCURRENCY = 5;
export const FAILED_NOTIFICATIONS_LIMIT = 100;

export const NOTIFICATION_JOB_OPTIONS = {
  attempts: 10,
  backoff: { type: 'exponential', delay: 5_000 },
  removeOnComplete: { count: 1_000 },
  removeOnFail: { count: 1_000 },
} as const;

export const WEBHOOK_TIMEOUT_MS = 10_000;

export const RETRYABLE_CLIENT_STATUSES: ReadonlySet<number> = new Set([408, 425, 429]);

export const NOTIFICATIONS_MESSAGES = {
  QUEUE_FAILED: (id: string): string => `Could not queue the notification ${id}`,
  DELIVERED: (id: string): string => `Notification ${id} delivered`,
  ATTEMPT_FAILED: (id: string, attempt: number, reason: string): string =>
    `Notification ${id} failed on attempt ${attempt}: ${reason}`,
  UNREACHABLE: 'the webhook could not be reached',
  NO_ADDRESS: 'there is no webhook address set',
  REJECTED: (status: number): string => `the webhook answered ${status}`,
} as const;
