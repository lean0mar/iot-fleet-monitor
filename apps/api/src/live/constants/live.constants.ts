export const HEARTBEAT_INTERVAL_MS = 15_000;
export const HEARTBEAT_EVENT = 'heartbeat';
export const LIVE_EVENTS_CHANNEL = 'fleet:live-events';

export const LIVE_REDIS_PUBLISHER = 'LIVE_REDIS_PUBLISHER';
export const LIVE_REDIS_SUBSCRIBER = 'LIVE_REDIS_SUBSCRIBER';

export const LIVE_MESSAGES = {
  INVALID_EVENT: 'Dropped a malformed live event from the Redis channel',
  PUBLISH_FAILED: (type: string): string => `Could not publish the ${type} live event to Redis`,
  SUBSCRIBE_FAILED: 'Could not subscribe to the live events channel',
} as const;
