import type { ILiveStatusDisplay, LiveStatus } from '../interfaces';

export const $LiveStatus = {
  Connecting: 'connecting',
  Live: 'live',
  Reconnecting: 'reconnecting',
} as const satisfies Readonly<Record<string, LiveStatus>>;

export const LIVE_STATUS_DISPLAY_MAP: Readonly<Record<LiveStatus, ILiveStatusDisplay>> = {
  [$LiveStatus.Connecting]: { label: 'Connecting', dotClass: 'bg-warn', textClass: 'text-warn', isPulsing: false },
  [$LiveStatus.Live]: { label: 'Live', dotClass: 'bg-signal', textClass: 'text-signal', isPulsing: true },
  [$LiveStatus.Reconnecting]: { label: 'Reconnecting', dotClass: 'bg-warn', textClass: 'text-warn', isPulsing: false },
};
