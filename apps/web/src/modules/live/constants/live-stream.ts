import type { IDebounceTiming, ILiveConnectionTiming } from '../interfaces';

export const LIVE_FEED_SIZE = 8;

export const RECONNECT_BACKOFF_FACTOR = 2;

export const MIN_BUCKET_MS = 1;

export const LIVE_CONNECTION_TIMING: ILiveConnectionTiming = {
  reconnectInitialMs: 1_000,
  reconnectMaxMs: 30_000,
  flushFallbackMs: 150,
};

export const LIVE_INVALIDATION_TIMING: IDebounceTiming = {
  waitMs: 300,
  maxWaitMs: 1_000,
};
