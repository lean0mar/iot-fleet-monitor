import { LIVE_EVENTS, type LiveEvent, type LiveEventName } from '@fleet/contracts';
import { $LiveSourceState, $LiveStatus, RECONNECT_BACKOFF_FACTOR } from '../constants';
import type { ILiveConnection, ILiveConnectionOptions, ILiveSource } from '../interfaces';
import { createFrameBatcher } from './frameBatcher';
import { parseLiveMessage } from './parseLiveMessage';

const EVENT_NAMES: readonly LiveEventName[] = Object.values(LIVE_EVENTS);

export const createLiveConnection = ({
  open,
  onStatus,
  onEvents,
  onReconnected,
  timing,
}: ILiveConnectionOptions): ILiveConnection => {
  let source: ILiveSource | null = null;
  let isClosed = false;
  let hasDisconnected = false;
  let retryDelayMs = timing.reconnectInitialMs;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  const batcher = createFrameBatcher<LiveEvent>(onEvents, timing.flushFallbackMs);
  const listeners = EVENT_NAMES.map((type) => ({
    type,
    listener: (message: MessageEvent<string>): void => {
      const event = parseLiveMessage(type, message.data);
      if (event) batcher.push(event);
    },
  }));

  const detach = (current: ILiveSource): void => {
    for (const { type, listener } of listeners) current.removeEventListener(type, listener);
    current.onopen = null;
    current.onerror = null;
    current.close();
  };

  const markDisconnected = (): void => {
    if (isClosed) return;
    hasDisconnected = true;
    onStatus($LiveStatus.Reconnecting);
  };

  const scheduleReconnect = (): void => {
    markDisconnected();
    if (isClosed || retryTimer !== null) return;
    const delayMs = retryDelayMs;
    retryDelayMs = Math.min(retryDelayMs * RECONNECT_BACKOFF_FACTOR, timing.reconnectMaxMs);
    retryTimer = setTimeout(() => {
      retryTimer = null;
      connect();
    }, delayMs);
  };

  const attach = (opened: ILiveSource): void => {
    source = opened;
    opened.onopen = () => {
      retryDelayMs = timing.reconnectInitialMs;
      onStatus($LiveStatus.Live);
      if (hasDisconnected) onReconnected();
      hasDisconnected = false;
    };
    opened.onerror = () => {
      if (opened.readyState !== $LiveSourceState.Closed) {
        markDisconnected();
        return;
      }
      detach(opened);
      if (source === opened) source = null;
      scheduleReconnect();
    };
    for (const { type, listener } of listeners) opened.addEventListener(type, listener);
  };

  const connect = (): void => {
    open()
      .then((opened) => {
        if (isClosed) {
          opened.close();
          return;
        }
        attach(opened);
      })
      .catch(() => {
        if (!isClosed) scheduleReconnect();
      });
  };

  connect();

  return {
    close: () => {
      isClosed = true;
      if (retryTimer !== null) clearTimeout(retryTimer);
      retryTimer = null;
      batcher.cancel();
      if (source) detach(source);
      source = null;
    },
  };
};
